const { Op } = require('sequelize');
const { PurchaseOrder, Wholesaler, Product, LowStockAlert, sequelize } = require('../models');
const { success, error } = require('../utils/response');
const reorderService = require('../services/reorderService');
const whatsappService = require('../services/whatsappService');

exports.list = async (req, res) => {
  try {
    const { status, product_id, page = 1, limit = 20 } = req.query;
    const where = {};
    if (status) where.status = status;
    if (product_id) where.product_id = product_id;

    const offset = (page - 1) * limit;
    const { count, rows } = await PurchaseOrder.findAndCountAll({
      where,
      include: [
        { model: Wholesaler, as: 'Wholesaler', attributes: ['id', 'name', 'whatsapp'] },
        { model: Product, as: 'Product', attributes: ['id', 'name', 'sku'] }
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10)
    });

    return success(res, { orders: rows, pagination: { total: count, page, limit } }, 'Orders retrieved');
  } catch (err) {
    return error(res, 'Failed to list orders', 500);
  }
};

exports.getOne = async (req, res) => {
  try {
    const order = await PurchaseOrder.findByPk(req.params.id, {
      include: [
        { model: Wholesaler, as: 'Wholesaler' },
        { model: Product, as: 'Product' }
      ]
    });
    if (!order) return error(res, 'Not found', 404);
    return success(res, order, 'Order retrieved');
  } catch (err) {
    return error(res, 'Failed', 500);
  }
};

exports.create = async (req, res) => {
  try {
    const { product_id, wholesaler_id, ordered_qty } = req.body;
    const po = await reorderService.manualReorder(product_id, wholesaler_id, ordered_qty, req.user.id);
    return success(res, po, 'Order created', 201);
  } catch (err) {
    return error(res, err.message || 'Failed', 500);
  }
};

exports.updateStatus = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { status } = req.body;
    const order = await PurchaseOrder.findByPk(req.params.id, { transaction: t });
    if (!order) {
      await t.rollback();
      return error(res, 'Not found', 404);
    }
    
    if (order.status === status) {
      await t.rollback();
      return success(res, order, 'Status already set');
    }

    if (status === 'delivered' && order.status !== 'delivered') {
      await Product.increment('stock_qty', { by: order.ordered_qty, where: { id: order.product_id }, transaction: t });
      await LowStockAlert.update({ is_resolved: true, resolved_at: new Date() }, { where: { po_id: order.id }, transaction: t });
      order.delivered_at = new Date();
    } else if (status === 'confirmed' && order.status !== 'confirmed') {
      order.confirmed_at = new Date();
    }

    order.status = status;
    await order.save({ transaction: t });
    await t.commit();
    return success(res, order, 'Status updated');
  } catch (err) {
    await t.rollback();
    console.error(err);
    return error(res, 'Failed', 500);
  }
};

exports.resendWA = async (req, res) => {
  try {
    const order = await PurchaseOrder.findByPk(req.params.id, { include: ['Wholesaler', 'Product'] });
    if (!order) return error(res, 'Not found', 404);
    await whatsappService.sendReorderRequest(order.Wholesaler, order.Product, order);
    return success(res, null, 'Resent WA');
  } catch (err) {
    return error(res, 'Failed', 500);
  }
};
