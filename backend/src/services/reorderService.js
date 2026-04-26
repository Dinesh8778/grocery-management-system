const { Op } = require('sequelize');
const { Product, LowStockAlert, WholesalerProduct, Wholesaler, PurchaseOrder, BillItem, Bill, sequelize } = require('../models');
const whatsappService = require('./whatsappService');

exports.checkAndTriggerAlerts = async (productIds) => {
  if (!productIds || productIds.length === 0) return [];

  const products = await Product.findAll({
    where: { id: { [Op.in]: productIds } }
  });

  const lowStockProducts = products.filter(p => p.stock_qty <= p.low_stock_threshold);
  const triggered = [];

  for (const product of lowStockProducts) {
    const existingAlert = await LowStockAlert.findOne({
      where: { product_id: product.id, is_resolved: false }
    });

    if (existingAlert) continue;

    const newAlert = await LowStockAlert.create({
      product_id: product.id,
      product_name: product.name,
      current_qty: product.stock_qty,
      threshold: product.low_stock_threshold
    });

    triggered.push(newAlert);
    console.log(`[ALERT] Created LowStockAlert for ${product.name}`);

    const wpList = await WholesalerProduct.findAll({
       where: { product_id: product.id },
       order: [['unit_cost', 'ASC']]
    });

    if (wpList.length > 0) {
       const wp = wpList[0];
       const wholesaler = await Wholesaler.findByPk(wp.wholesaler_id);
       if (wholesaler) {
         const po = await exports.generatePurchaseOrder(product, wholesaler, null, wp);
         try {
           await whatsappService.sendReorderRequest(wholesaler, product, po);
         } catch(e) {
           console.error('[WA-REORDER] Error sending mock wa:', e.message);
         }
       }
    }
  }

  return triggered;
};

exports.getSuggestedQty = async (productId, productObj = null) => {
  const product = productObj || await Product.findByPk(productId);
  if (!product) return { avg_daily: 0, suggested_qty: 0, basis: 'Not found' };

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const soldItems = await BillItem.findAll({
    where: { product_id: productId },
    include: [{
      model: Bill,
      as: 'bill',
      required: true,
      where: { created_at: { [Op.gte]: thirtyDaysAgo } }
    }]
  });

  const totalSold = soldItems.reduce((sum, item) => sum + parseInt(item.qty, 10), 0);
  const avg_daily = totalSold / 30;
  
  const productReorderQty = product.reorder_qty || 20; 
  const calculated = Math.ceil(avg_daily * 14);
  const suggested_qty = Math.max(productReorderQty, calculated);

  return { avg_daily, suggested_qty, basis: '30-day average' };
};

exports.generatePurchaseOrder = async (product, wholesaler, createdBy = null, wp = null) => {
  const { suggested_qty } = await exports.getSuggestedQty(product.id, product);

  const finalQty = Math.max(suggested_qty, wp ? wp.min_order_qty : 1);
  const cost = wp ? wp.unit_cost : product.cost_price;

  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const startOfDay = new Date();
  startOfDay.setHours(0,0,0,0);

  const count = await PurchaseOrder.count({
    where: { created_at: { [Op.gte]: startOfDay } }
  });
  const seq = String(count + 1).padStart(4, '0');
  const po_number = `PO-${dateStr}-${seq}`;

  const po = await PurchaseOrder.create({
    po_number,
    wholesaler_id: wholesaler.id,
    product_id: product.id,
    product_name: product.name,
    ordered_qty: finalQty,
    unit_cost: cost,
    total_cost: parseFloat((finalQty * (cost || 0)).toFixed(2)),
    status: 'pending',
    created_by: createdBy
  });
  console.log(`[REORDER] Generated PO: ${po_number}`);

  await LowStockAlert.update(
    { po_id: po.id },
    { where: { product_id: product.id, is_resolved: false } }
  );

  return po;
};

exports.manualReorder = async (productId, wholesalerId, qty, userId) => {
  const product = await Product.findByPk(productId);
  const wholesaler = await Wholesaler.findByPk(wholesalerId);
  if (!product || !wholesaler) throw new Error('Product or Wholesaler not found');

  const wp = await WholesalerProduct.findOne({ where: { product_id: productId, wholesaler_id: wholesalerId } });

  const cost = wp ? wp.unit_cost : product.cost_price;
  
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const startOfDay = new Date();
  startOfDay.setHours(0,0,0,0);

  const count = await PurchaseOrder.count({
    where: { created_at: { [Op.gte]: startOfDay } }
  });
  const seq = String(count + 1).padStart(4, '0');
  const po_number = `PO-${dateStr}-${seq}`;

  const po = await PurchaseOrder.create({
    po_number,
    wholesaler_id: wholesaler.id,
    product_id: product.id,
    product_name: product.name,
    ordered_qty: qty,
    unit_cost: cost,
    total_cost: parseFloat((qty * (cost || 0)).toFixed(2)),
    status: 'pending',
    created_by: userId
  });
  console.log(`[REORDER] Manual PO Created: ${po_number}`);

  await LowStockAlert.update(
    { po_id: po.id },
    { where: { product_id: product.id, is_resolved: false } }
  );

  try {
    await whatsappService.sendReorderRequest(wholesaler, product, po);
  } catch(err) {
    console.error(`[WA-REORDER] Manual WA fail for PO ${po.po_number}:`, err.message);
  }

  return po;
};
