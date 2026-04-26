const { Op } = require('sequelize');
const { LowStockAlert, Product, PurchaseOrder, sequelize } = require('../models');
const { success, error } = require('../utils/response');

exports.getActive = async (req, res) => {
  try {
    const alerts = await LowStockAlert.findAll({
      where: { is_resolved: false },
      include: [
        { model: Product, as: 'Product', attributes: ['id', 'name', 'category', 'sku'] },
        { model: PurchaseOrder, as: 'PurchaseOrder', attributes: ['id', 'po_number', 'status'] }
      ],
      order: [['created_at', 'DESC']]
    });
    return success(res, alerts, 'Active alerts retrieved');
  } catch (err) {
    return error(res, 'Failed', 500);
  }
};

exports.getSummary = async (req, res) => {
  try {
    const low_stock_count = await Product.count({ where: { stock_qty: { [Op.lte]: sequelize.col('low_stock_threshold') } } });
    const pending_orders = await PurchaseOrder.count({ where: { status: 'pending' } });
    const unresolved_alerts = await LowStockAlert.count({ where: { is_resolved: false } });
    return success(res, { low_stock_count, pending_orders, unresolved_alerts }, 'Summary retrieved');
  } catch (err) {
    return error(res, 'Failed', 500);
  }
};

exports.resolve = async (req, res) => {
  try {
    const alert = await LowStockAlert.findByPk(req.params.id);
    if (!alert) return error(res, 'Not found', 404);
    await alert.update({ is_resolved: true, resolved_at: new Date() });
    return success(res, alert, 'Resolved manually');
  } catch (err) {
    return error(res, 'Failed', 500);
  }
};
