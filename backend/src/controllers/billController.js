// [CONTROLLER] Bills - POS billing with stock management
const { Op } = require('sequelize');
const { sequelize } = require('../config/db');
const { Bill, BillItem, Product, Customer, User } = require('../models');
const pdfService = require('../services/pdfService');
const whatsappService = require('../services/whatsappService');
const reorderService = require('../services/reorderService');
const { success, error } = require('../utils/response');
const path = require('path');
const fs = require('fs');

/**
 * Generate bill number: BILL-YYYYMMDD-XXXX
 * XXXX = zero-padded count of bills today + 1
 */
const generateBillNumber = async (t) => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const startOfDay = new Date(today.setHours(0, 0, 0, 0));
  const endOfDay = new Date(today.setHours(23, 59, 59, 999));

  const count = await Bill.count({
    where: { created_at: { [Op.between]: [startOfDay, endOfDay] } },
    transaction: t,
  });

  const seq = String(count + 1).padStart(4, '0');
  return `BILL-${dateStr}-${seq}`;
};

// GET /api/bills
const getBills = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const { count, rows } = await Bill.findAndCountAll({
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
        { model: User, as: 'cashier', attributes: ['id', 'name'] },
      ],
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });

    return success(res, {
      bills: rows,
      pagination: { total: count, page, limit, pages: Math.ceil(count / limit) },
    }, 'Bills retrieved');
  } catch (err) {
    console.error('[BILLS] getBills error:', err.message);
    return error(res, 'Failed to retrieve bills.', 500);
  }
};

// GET /api/bills/:id
const getBill = async (req, res) => {
  try {
    const bill = await Bill.findByPk(req.params.id, {
      include: [
        { model: BillItem, as: 'items' },
        { model: Customer, as: 'customer' },
        { model: User, as: 'cashier', attributes: ['id', 'name'] },
      ],
    });

    if (!bill) return error(res, 'Bill not found.', 404);
    return success(res, bill, 'Bill retrieved');
  } catch (err) {
    console.error('[BILLS] getBill error:', err.message);
    return error(res, 'Failed to retrieve bill.', 500);
  }
};

// POST /api/bills
const createBill = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const { items, customer_phone, customer_name, payment_method, discount, card_last4, card_type } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      await t.rollback();
      return error(res, 'Cart items are required.', 400);
    }

    // 1. Validate and fetch all products
    const productIds = items.map((i) => i.product_id);
    const products = await Product.findAll({
      where: { id: { [Op.in]: productIds }, is_active: true },
      transaction: t,
      lock: t.LOCK.UPDATE, // row-level lock for atomic stock update
    });

    const productMap = {};
    products.forEach((p) => { productMap[p.id] = p; });

    // 2. Check stock availability
    for (const item of items) {
      const product = productMap[item.product_id];
      if (!product) {
        await t.rollback();
        return error(res, `Product ID ${item.product_id} not found.`, 400);
      }
      if (product.stock_qty < item.qty) {
        await t.rollback();
        return error(res, `Insufficient stock for "${product.name}". Available: ${product.stock_qty}, Requested: ${item.qty}`, 400);
      }
    }

    // 3. Find or create customer
    let customer = null;
    if (customer_phone) {
      customer = await Customer.findOne({ where: { phone: customer_phone }, transaction: t });
      if (!customer && customer_name) {
        customer = await Customer.create({ name: customer_name, phone: customer_phone }, { transaction: t });
      }
    }

    // 4. Calculate totals
    let subtotal = 0;
    let tax_amount = 0;
    const billItemsData = [];

    for (const item of items) {
      const product = productMap[item.product_id];
      const unitPrice = parseFloat(product.price);
      const qty = parseInt(item.qty, 10);
      const taxPercent = parseFloat(product.tax_percent || 0);
      const lineBase = unitPrice * qty;
      const lineTax = (lineBase * taxPercent) / 100;
      const lineTotal = lineBase + lineTax;

      subtotal += lineBase;
      tax_amount += lineTax;

      billItemsData.push({
        product_id: product.id,
        product_name: product.name,
        qty,
        unit_price: unitPrice,
        tax_percent: taxPercent,
        line_total: parseFloat(lineTotal.toFixed(2)),
      });
    }

    const discountAmt = parseFloat(discount || 0);
    const total = parseFloat((subtotal + tax_amount - discountAmt).toFixed(2));

    // 5. Generate bill number
    const bill_number = await generateBillNumber(t);

    // 6. Create Bill in transaction
    const bill = await Bill.create({
      bill_number,
      customer_id: customer ? customer.id : null,
      cashier_id: req.user.id,
      subtotal: parseFloat(subtotal.toFixed(2)),
      tax_amount: parseFloat(tax_amount.toFixed(2)),
      discount: discountAmt,
      total,
      payment_method: payment_method || 'cash',
      status: 'paid',
      payment_meta: card_last4 ? { card_last4, card_type: card_type || 'credit' } : {},
    }, { transaction: t });

    // 7. Create BillItems
    const billItemsWithBillId = billItemsData.map((item) => ({ ...item, bill_id: bill.id }));
    await BillItem.bulkCreate(billItemsWithBillId, { transaction: t });

    // 8. Deduct stock atomically
    for (const item of items) {
      await Product.decrement('stock_qty', {
        by: item.qty,
        where: { id: item.product_id },
        transaction: t,
      });
    }

    reorderService.checkAndTriggerAlerts(productIds)
      .catch(err => console.error('[REORDER-CHECK]', err.message));

    await t.commit();

    console.log(`[BILLS] Created bill: ${bill_number}, total: ₹${total}`);

    // 9. Async: generate PDF and send WhatsApp (do NOT block response)
    const fullBill = await Bill.findByPk(bill.id, {
      include: [
        { model: BillItem, as: 'items' },
        { model: Customer, as: 'customer' },
        { model: User, as: 'cashier', attributes: ['id', 'name'] },
      ],
    });

    setImmediate(async () => {
      try {
        const pdfPath = await pdfService.generateInvoice(fullBill, fullBill.items, fullBill.customer);
        await Bill.update({ pdf_path: pdfPath }, { where: { id: bill.id } });
        console.log(`[BILLS] PDF generated: ${pdfPath}`);

        if (customer) {
          const pdfUrl = `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/bills/${bill.id}/pdf`;
          await whatsappService.sendBillMessage(customer.phone, bill_number, total, pdfUrl, customer.name);
          await Bill.update({ wa_sent: true }, { where: { id: bill.id } });

          // Send feedback request after 1 second delay
          setTimeout(async () => {
            try {
              await whatsappService.sendFeedbackRequest(customer.phone, bill_number, bill.id, customer.name);
            } catch (e) {
              console.error('[BILLS] Feedback WA send failed:', e.message);
            }
          }, 1000);
        }
      } catch (asyncErr) {
        console.error('[BILLS] Async PDF/WA error:', asyncErr.message);
      }
    });

    return success(res, {
      bill_id: bill.id,
      bill_number,
      subtotal: parseFloat(subtotal.toFixed(2)),
      tax_amount: parseFloat(tax_amount.toFixed(2)),
      discount: discountAmt,
      total,
      payment_method: payment_method || 'cash',
      customer: customer ? { id: customer.id, name: customer.name, phone: customer.phone } : null,
      items: billItemsData,
    }, 'Bill created successfully', 201);
  } catch (err) {
    await t.rollback();
    console.error('[BILLS] createBill error:', err.message);
    return error(res, 'Failed to create bill.', 500);
  }
};

// GET /api/bills/:id/pdf
const jwt = require('jsonwebtoken');

const getBillPdf = async (req, res) => {
  try {
    const token =
      req.query.token ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.split(' ')[1]
        : null);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    try {
      jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token.'
      });
    }

    const bill = await Bill.findByPk(req.params.id, {
      include: [
        {
          model: BillItem,
          as:    'items', // Note: use 'items' here as per existing models/index.js
          required: false
        },
        {
          model: Customer,
          as:    'customer', // Existing alias
          required: false
        }
      ]
    });

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: 'Bill not found.'
      });
    }

    console.log('[PDF-GEN] Generating for bill:', bill.bill_number);
    console.log('[PDF-GEN] Items count:', bill.items?.length ?? 0);

    let pdfBuffer;
    try {
      pdfBuffer = await pdfService.generateInvoiceBuffer(bill);
    } catch (pdfErr) {
      console.error('[PDF-GEN] pdfService error:', pdfErr.message, pdfErr.stack);
      return res.status(500).json({
        success: false,
        message: 'PDF generation failed: ' + pdfErr.message
      });
    }

    if (!pdfBuffer || pdfBuffer.length === 0) {
      return res.status(500).json({
        success: false,
        message: 'PDF buffer is empty — check pdfService.'
      });
    }

    const filename = (bill.bill_number || 'invoice')
      .replace(/[^a-zA-Z0-9-_]/g, '_') + '.pdf';

    res.setHeader('Content-Type',        'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length',      pdfBuffer.length);
    res.setHeader('Cache-Control',       'no-cache');
    return res.send(pdfBuffer);

  } catch (err) {
    console.error('[PDF-DOWNLOAD] Unexpected error:', err.message, err.stack);
    return res.status(500).json({
      success: false,
      message: 'Unexpected error: ' + err.message
    });
  }
};

const createBillFromOrder = async (orderId) => {
  const { Order, OrderItem } = require('../models');
  const order = await Order.findByPk(orderId, {
    include: [
      { model: OrderItem, as: 'OrderItems' },
      { model: Customer,  as: 'Customer' },
      { model: User, as: 'Cashier' }
    ]
  });
  if (!order) throw new Error('Order not found: ' + orderId);

  // Generate bill_number matching existing format: BILL-YYYYMMDD-XXXX
  const dateStr   = new Date().toISOString().slice(0,10).replace(/-/g,'');
  const billCount = await Bill.count();
  const billNum   = `BILL-${dateStr}-${String(billCount+1).padStart(4,'0')}`;

  const bill = await Bill.create({
    bill_number:    billNum,
    customer_id:    order.customer_id,
    cashier_id:     order.cashier_id,
    subtotal:       order.subtotal,
    tax_amount:     order.tax_amount,
    discount:       order.discount,
    total:          order.total,
    payment_method: order.payment_method,
    status:         'paid'
  });

  const billItems = await BillItem.bulkCreate(
    (order.OrderItems || []).map(i => ({
      bill_id:      bill.id,
      product_id:   i.product_id,
      product_name: i.product_name,
      qty:          i.qty,
      unit_price:   i.unit_price,
      tax_percent:  i.tax_percent,
      line_total:   i.line_total
    }))
  );

  // Generate PDF and save path
  const fullBill = await Bill.findByPk(bill.id, {
    include: [
      { model: BillItem, as: 'items' },
      { model: Customer, as: 'customer' },
      { model: User, as: 'cashier', attributes: ['id', 'name'] },
    ],
  });

  const pdfPath = await pdfService.generateInvoice(fullBill, fullBill.items, fullBill.customer);
  await bill.update({ pdf_path: pdfPath });
  await order.update({ bill_id: bill.id, pdf_path: pdfPath });

  return bill;
};

module.exports = { getBills, getBill, createBill, getBillPdf, createBillFromOrder };
