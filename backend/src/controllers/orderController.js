const { sequelize } = require('../config/db');
const { Order, OrderItem, Product, Customer } = require('../models');
const { success, error } = require('../utils/response');

/*
 * POST /api/orders/preview
 * Validate cart and return calculated totals WITHOUT saving.
 */
exports.previewOrder = async (req, res) => {
  try {
    const { items, discount = 0, payment_method } = req.body;

    if (!items || items.length === 0) {
      return error(res, 'Cart is empty.', 400);
    }

    // Fetch each product and validate stock
    const productIds = items.map(i => i.product_id);
    const products = await Product.findAll({ where: { id: productIds } });

    const errors = [];
    const lineItems = items.map(item => {
      const product = products.find(p => p.id === item.product_id);
      if (!product) {
        errors.push(`Product ID ${item.product_id} not found.`);
        return null;
      }
      if (product.stock_qty < item.qty) {
        errors.push(`${product.name}: only ${product.stock_qty} units in stock.`);
        return null;
      }
      const lineTotal = parseFloat(product.price) * item.qty *
        (1 + parseFloat(product.tax_percent || 0) / 100);
      return {
        product_id:   product.id,
        product_name: product.name,
        sku:          product.sku,
        category:     product.category,
        qty:          item.qty,
        unit_price:   parseFloat(product.price),
        tax_percent:  parseFloat(product.tax_percent || 0),
        line_total:   parseFloat(lineTotal.toFixed(2))
      };
    });

    if (errors.length > 0) {
      return error(res, errors.join(' | '), 400);
    }

    const subtotal   = lineItems.reduce((s, i) => s + i.unit_price * i.qty, 0);
    const taxAmount  = lineItems.reduce(
      (s, i) => s + (i.unit_price * i.qty * i.tax_percent / 100), 0);
    const safeDiscount = Math.min(parseFloat(discount) || 0, subtotal + taxAmount);
    const total      = parseFloat((subtotal + taxAmount - safeDiscount).toFixed(2));

    return success(res, {
      items: lineItems,
      subtotal:    parseFloat(subtotal.toFixed(2)),
      tax_amount:  parseFloat(taxAmount.toFixed(2)),
      discount:    safeDiscount,
      total,
      payment_method: payment_method || 'cash'
    }, 'Preview calculated.');
  } catch (err) {
    console.error('[ORDER-PREVIEW]', err.message);
    return error(res, err.message, 500);
  }
};

/*
 * POST /api/orders/confirm
 */
exports.confirmOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      items,
      customer_phone,
      customer_name,
      payment_method = 'cash',
      amount_paid,
      discount = 0,
      notes
    } = req.body;
    const cashierId = req.user.id;

    // 1. Validate inputs
    if (!items || items.length === 0) {
      await t.rollback();
      return error(res, 'Cart is empty.', 400);
    }
    if (!payment_method) {
      await t.rollback();
      return error(res, 'Payment method is required.', 400);
    }
    if (payment_method === 'cash') {
      const paid = parseFloat(amount_paid);
      if (isNaN(paid) || paid <= 0) {
        await t.rollback();
        return error(res, 'Amount paid is required for cash payment.', 400);
      }
    }
    if (customer_phone && !/^[6-9]\d{9}$/.test(customer_phone.replace(/\D/g, ''))) {
      await t.rollback();
      return error(res, 'Invalid Indian full 10-digit mobile number format.', 400);
    }

    // 2. Fetch products and validate stock (inside transaction)
    const productIds = items.map(i => i.product_id);
    const products   = await Product.findAll({
      where: { id: productIds },
      lock: t.LOCK.UPDATE,
      transaction: t
    });

    const stockErrors = [];
    items.forEach(item => {
      const p = products.find(p => p.id === item.product_id);
      if (!p)               stockErrors.push(`Product ${item.product_id} not found.`);
      else if (p.stock_qty < item.qty)
        stockErrors.push(`${p.name}: only ${p.stock_qty} left, requested ${item.qty}.`);
    });
    if (stockErrors.length) {
      await t.rollback();
      return error(res, stockErrors.join(' | '), 400);
    }

    // 3. Calculate totals
    const lineItems  = items.map(item => {
      const p = products.find(p => p.id === item.product_id);
      return {
        product_id:   p.id,
        product_name: p.name,
        sku:          p.sku,
        category:     p.category,
        qty:          item.qty,
        unit_price:   parseFloat(p.price),
        tax_percent:  parseFloat(p.tax_percent || 0),
        line_total:   parseFloat(
          (parseFloat(p.price) * item.qty *
           (1 + parseFloat(p.tax_percent || 0) / 100)).toFixed(2))
      };
    });

    const subtotal        = lineItems.reduce((s, i) => s + i.unit_price * i.qty, 0);
    const taxAmount       = lineItems.reduce((s, i) => s + i.unit_price * i.qty * i.tax_percent / 100, 0);
    const safeDiscount    = Math.min(parseFloat(discount) || 0, subtotal + taxAmount);
    const total           = parseFloat((subtotal + taxAmount - safeDiscount).toFixed(2));
    const amountPaid      = parseFloat(amount_paid) || total;
    const changeReturned  = Math.max(0, parseFloat((amountPaid - total).toFixed(2)));

    // 4. Find or create customer
    let customerId = null;
    if (customer_phone) {
      const phone = customer_phone.replace(/\D/g, '');
      let customer = await Customer.findOne({ where: { phone }, transaction: t });
      if (!customer && customer_name) {
        customer = await Customer.create(
          { name: customer_name, phone },
          { transaction: t }
        );
      }
      customerId = customer?.id || null;
    }

    // 5. Generate order number: TXN-YYYYMMDD-XXXX
    const dateStr     = new Date().toISOString().slice(0,10).replace(/-/g,'');
    const todayCount  = await Order.count({
      where: sequelize.where(
        sequelize.fn('DATE', sequelize.col('created_at')),
        new Date().toISOString().slice(0,10)
      ),
      transaction: t
    });
    const orderNumber = `TXN-${dateStr}-${String(todayCount + 1).padStart(4,'0')}`;

    // 6. Create Order record
    const order = await Order.create({
      order_number:    orderNumber,
      cashier_id:      cashierId,
      customer_id:     customerId,
      customer_phone:  customer_phone || null,
      customer_name:   customer_name  || null,
      subtotal:        parseFloat(subtotal.toFixed(2)),
      tax_amount:      parseFloat(taxAmount.toFixed(2)),
      discount:        safeDiscount,
      total,
      amount_paid:     amountPaid,
      change_returned: changeReturned,
      payment_method,
      status:          'completed',
      whatsapp_status: 'pending',
      notes:           notes || null
    }, { transaction: t });

    // 7. Create OrderItems
    await OrderItem.bulkCreate(
      lineItems.map(i => ({ ...i, order_id: order.id })),
      { transaction: t }
    );

    // 8. Deduct stock atomically
    for (const item of lineItems) {
      await Product.decrement('stock_qty', {
        by:          item.qty,
        where:       { id: item.product_id },
        transaction: t
      });
    }

    // 9. Commit
    await t.commit();

    // 10. Fire async side effects
    setImmediate(async () => {
      try {
        const billService = require('../services/pdfService');
        const bill        = await require('./billController')
          .createBillFromOrder(order.id);

        const reorderService = require('../services/reorderService');
        await reorderService.checkAndTriggerAlerts(productIds);

        const pdfService = require('../services/pdfService');
        const pdfFilepath = await pdfService.generateInvoice(order);
        
        await Order.update({ pdf_path: pdfFilepath }, { where: { id: order.id } });

        // Add the locally created line items into the order object temporarily
        order.OrderItems = lineItems;

        const waService = require('../services/whatsappService');
        const waResult = await waService.sendInvoiceAttachment(
          customer_phone,
          order,
          pdfFilepath
        );

        await Order.update(
          { 
            whatsapp_status: waResult.success ? 'sent' : 'failed',
            message_sent_at: new Date()
          },
          { where: { id: order.id } }
        );
      } catch (e) {
        console.error('[ORDER-ASYNC]', e.message);
      }
    });

    // 11. Return success response
    return success(res, {
      order_id:       order.id,
      order_number:   orderNumber,
      total,
      amount_paid:    amountPaid,
      change_returned: changeReturned,
      payment_method,
      status:         'completed',
      items:          lineItems,
      customer_name:  customer_name || 'Walk-in',
      customer_phone: customer_phone || null
    }, 'Purchase completed successfully.', 201);

  } catch (err) {
    await t.rollback();
    console.error('[ORDER-CONFIRM]', err.message, err.stack);
    return error(res, err.message || 'Failed to complete purchase.', 500);
  }
};

exports.list = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, date, cashier_id } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (status) where.status = status;
    if (cashier_id) where.cashier_id = cashier_id;
    if (date) {
      where.created_at = sequelize.where(
        sequelize.fn('DATE', sequelize.col('created_at')),
        date
      );
    }

    const { count, rows } = await Order.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']],
      include: [
        { model: Customer, as: 'Customer', attributes: ['id', 'name', 'phone'] },
        { model: require('../models/User'), as: 'Cashier', attributes: ['id', 'name'] }
      ]
    });

    return success(res, {
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / limit),
      orders: rows
    });
  } catch (err) {
    console.error('[ORDER-LIST]', err.message);
    return error(res, err.message, 500);
  }
};

exports.getOne = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [
        { model: OrderItem, as: 'OrderItems' },
        { model: Customer, as: 'Customer', attributes: ['id', 'name', 'phone'] },
        { model: require('../models/User'), as: 'Cashier', attributes: ['id', 'name'] }
      ]
    });
    if (!order) return error(res, 'Order not found', 404);
    return success(res, order);
  } catch (err) {
    console.error('[ORDER-GET]', err.message);
    return error(res, err.message, 500);
  }
};

exports.cancel = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [{ model: OrderItem, as: 'OrderItems' }],
      transaction: t
    });

    if (!order) {
      await t.rollback();
      return error(res, 'Order not found', 404);
    }

    if (order.status === 'cancelled') {
      await t.rollback();
      return error(res, 'Order already cancelled', 400);
    }

    // Only allow if within a certain time or not completed...
    // as per instructions: cancel a pending/completed order.
    // If cancelling a completed order: restore stock quantities
    if (order.status === 'completed') {
      for (const item of order.OrderItems) {
        await Product.increment('stock_qty', {
          by: item.qty,
          where: { id: item.product_id },
          transaction: t
        });
      }
    }

    order.status = 'cancelled';
    await order.save({ transaction: t });
    await t.commit();
    return success(res, order, 'Order cancelled successfully');
  } catch (err) {
    await t.rollback();
    console.error('[ORDER-CANCEL]', err.message);
    return error(res, err.message, 500);
  }
};

exports.resendWhatsApp = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [{ model: OrderItem, as: 'OrderItems' }]
    });

    if (!order) return error(res, 'Order not found', 404);
    if (!order.customer_phone) return error(res, 'No WhatsApp number present.', 400);

    const pdfService = require('../services/pdfService');
    const waService = require('../services/whatsappService');

    let pdfFilepath = order.pdf_path;
    const fs = require('fs');

    if (!pdfFilepath || !fs.existsSync(pdfFilepath)) {
      pdfFilepath = await pdfService.generateInvoice(order);
      await order.update({ pdf_path: pdfFilepath });
    }

    const waResult = await waService.sendInvoiceAttachment(order.customer_phone, order, pdfFilepath);
    const newStatus = waResult.success ? 'sent' : 'failed';
    
    await order.update({ 
      whatsapp_status: newStatus,
      message_sent_at: new Date()
    });

    if (!waResult.success) {
      return error(res, 'Failed to resend: ' + waResult.error, 500);
    }
    
    return success(res, { status: newStatus }, 'WhatsApp message successfully resent.');

  } catch (err) {
    console.error('[WA-RESEND]', err.message);
    return error(res, err.message, 500);
  }
};

const jwt        = require('jsonwebtoken');
const pdfService = require('../services/pdfService');

exports.downloadPdf = async (req, res) => {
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

    const order = await Order.findByPk(req.params.id, {
      include: [
        {
          model: OrderItem,
          as:    'OrderItems',
          required: false
        },
        {
          model: Customer,
          as:    'Customer',
          required: false
        }
      ]
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    console.log('[PDF-GEN] Generating for order:', order.order_number);
    console.log('[PDF-GEN] Items count:', order.OrderItems?.length ?? 0);

    let pdfBuffer;
    try {
      pdfBuffer = await pdfService.generateInvoiceBuffer(order);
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

    const filename = (order.order_number || 'invoice')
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
