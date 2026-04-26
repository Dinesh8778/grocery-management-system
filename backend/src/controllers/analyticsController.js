// [CONTROLLER] Analytics - dashboard metrics and reports
const analyticsService = require('../services/analyticsService');
const { Product, PurchaseOrder, LowStockAlert } = require('../models');
const { sequelize } = require('../config/db');
const { Op } = require('sequelize');
const { success, error } = require('../utils/response');

// GET /api/analytics/dashboard
const getDashboard = async (req, res) => {
  try {
    const data = await analyticsService.getDashboardMetrics();

    const low_stock_count = await Product.count({ where: { stock_qty: { [Op.lte]: sequelize.col('low_stock_threshold') } } });
    const pending_orders = await PurchaseOrder.count({ where: { status: 'pending' } });
    const unresolved_alerts = await LowStockAlert.count({ where: { is_resolved: false } });
    const recent_alerts = await LowStockAlert.findAll({ where: { is_resolved: false }, limit: 5, order: [['created_at', 'DESC']] });

    data.reorder_summary = {
      low_stock_count,
      pending_orders,
      unresolved_alerts,
      recent_alerts
    };

    return success(res, data, 'Dashboard metrics retrieved');
  } catch (err) {
    console.error('[ANALYTICS] getDashboard error:', err.message);
    return error(res, 'Failed to retrieve dashboard metrics.', 500);
  }
};

// GET /api/analytics/sales?range=week|month|last_month
const getSalesReport = async (req, res) => {
  try {
    const { range = 'week' } = req.query;
    const data = await analyticsService.getSalesReport(range);
    return success(res, data, 'Sales report retrieved');
  } catch (err) {
    console.error('[ANALYTICS] getSalesReport error:', err.message);
    return error(res, 'Failed to retrieve sales report.', 500);
  }
};

module.exports = { getDashboard, getSalesReport };
