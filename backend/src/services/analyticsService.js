// [SERVICE] Analytics - dashboard metrics and sales reports
const { sequelize } = require('../config/db');
const { Bill, BillItem, Order, OrderItem, Product, Feedback } = require('../models');
const { Op, fn, col, literal } = require('sequelize');

/**
 * Get all dashboard metrics
 */
const getDashboardMetrics = async () => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  // Today's sales
  let today_sales = 0;
  let today_bills_count = 0;
  let today_avg_bill = 0;

  const todayOrders = await Order.findAll({
    where: { created_at: { [Op.between]: [startOfDay, endOfDay] }, status: 'completed' },
    attributes: ['total'],
    raw: true,
  });

  if (todayOrders.length > 0) {
    today_sales = todayOrders.reduce((sum, o) => sum + parseFloat(o.total), 0);
    today_bills_count = todayOrders.length;
    today_avg_bill = today_sales / today_bills_count;
  } else {
    // Fallback to bills
    const todayBills = await Bill.findAll({
      where: { created_at: { [Op.between]: [startOfDay, endOfDay] }, status: 'paid' },
      attributes: ['total'],
      raw: true,
    });
    today_sales = todayBills.reduce((sum, b) => sum + parseFloat(b.total), 0);
    today_bills_count = todayBills.length;
    today_avg_bill = today_bills_count > 0 ? today_sales / today_bills_count : 0;
  }

  // Weekly sales (last 7 days)
  const weekly_sales = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0);
    const dayEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);

    const dayOrders = await Order.findAll({
      where: { created_at: { [Op.between]: [dayStart, dayEnd] }, status: 'completed' },
      attributes: ['total'],
      raw: true,
    });

    if (dayOrders.length > 0) {
      const dayTotal = dayOrders.reduce((sum, o) => sum + parseFloat(o.total), 0);
      weekly_sales.push({
        date: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
        total: parseFloat(dayTotal.toFixed(2)),
        count: dayOrders.length,
      });
    } else {
      // Fallback
      const dayBills = await Bill.findAll({
        where: { created_at: { [Op.between]: [dayStart, dayEnd] }, status: 'paid' },
        attributes: ['total'],
        raw: true,
      });
      const dayTotal = dayBills.reduce((sum, b) => sum + parseFloat(b.total), 0);
      weekly_sales.push({
        date: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
        total: parseFloat(dayTotal.toFixed(2)),
        count: dayBills.length,
      });
    }
  }

  // Top 5 products by quantity sold
  let topProductsRaw = await OrderItem.findAll({
    include: [
      {
        model: Order,
        as: 'Order',
        attributes: [],
        where: { status: 'completed' }
      }
    ],
    attributes: [
      'product_id',
      'product_name',
      [fn('SUM', col('qty')), 'total_qty'],
      [fn('SUM', col('line_total')), 'total_revenue'],
    ],
    group: ['product_id', 'product_name'],
    order: [[literal('total_qty'), 'DESC']],
    limit: 5,
    raw: true,
  });

  if (topProductsRaw.length === 0) {
    // Fallback
    topProductsRaw = await BillItem.findAll({
      attributes: [
        'product_id',
        'product_name',
        [fn('SUM', col('qty')), 'total_qty'],
        [fn('SUM', col('line_total')), 'total_revenue'],
      ],
      group: ['product_id', 'product_name'],
      order: [[literal('total_qty'), 'DESC']],
      limit: 5,
      raw: true,
    });
  }

  const top_products = topProductsRaw.map((p) => ({
    product_id: p.product_id,
    product_name: p.product_name,
    total_qty: parseInt(p.total_qty, 10),
    total_revenue: parseFloat(parseFloat(p.total_revenue).toFixed(2)),
  }));

  // Low stock products
  const allProducts = await Product.findAll({
    where: { is_active: true },
    attributes: ['id', 'name', 'sku', 'category', 'stock_qty', 'low_stock_threshold'],
    raw: true,
  });
  const low_stock_products = allProducts.filter((p) => p.stock_qty <= p.low_stock_threshold);

  // Average feedback rating
  const feedbackStats = await Feedback.findOne({
    attributes: [
      [fn('AVG', col('rating')), 'avg_rating'],
      [fn('COUNT', col('id')), 'total_count'],
    ],
    raw: true,
  });

  // Monthly profit/loss (current month)
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  let monthlyRevenue = 0;
  let monthlyCost = 0;

  const monthlyOrderItems = await OrderItem.findAll({
    include: [
      {
        model: Order,
        as: 'Order',
        where: { created_at: { [Op.between]: [monthStart, monthEnd] }, status: 'completed' },
        attributes: [],
      },
    ],
    attributes: ['product_id', 'qty', 'unit_price', 'line_total'],
    raw: true,
  });

  // Estimate cost using product cost_price
  const productCosts = await Product.findAll({ attributes: ['id', 'cost_price'], raw: true });
  const costMap = {};
  productCosts.forEach((p) => { costMap[p.id] = parseFloat(p.cost_price || 0); });

  if (monthlyOrderItems.length > 0) {
    monthlyRevenue = monthlyOrderItems.reduce((sum, i) => sum + parseFloat(i.line_total), 0);
    monthlyCost = monthlyOrderItems.reduce((sum, i) => sum + (costMap[i.product_id] || 0) * i.qty, 0);
  } else {
    // Fallback
    const monthlyBillItems = await BillItem.findAll({
      include: [
        {
          model: Bill,
          as: 'bill',
          where: { created_at: { [Op.between]: [monthStart, monthEnd] }, status: 'paid' },
          attributes: [],
        },
      ],
      attributes: ['product_id', 'qty', 'unit_price', 'line_total'],
      raw: true,
    });
    monthlyRevenue = monthlyBillItems.reduce((sum, i) => sum + parseFloat(i.line_total), 0);
    monthlyCost = monthlyBillItems.reduce((sum, i) => sum + (costMap[i.product_id] || 0) * i.qty, 0);
  }

  return {
    today_sales: parseFloat(today_sales.toFixed(2)),
    today_bills_count,
    today_avg_bill: parseFloat(today_avg_bill.toFixed(2)),
    weekly_sales,
    top_products,
    low_stock_products,
    avg_rating: parseFloat(feedbackStats?.avg_rating || 0).toFixed(1),
    total_feedback: parseInt(feedbackStats?.total_count || 0, 10),
    monthly_revenue: parseFloat(monthlyRevenue.toFixed(2)),
    monthly_cost: parseFloat(monthlyCost.toFixed(2)),
    monthly_profit: parseFloat((monthlyRevenue - monthlyCost).toFixed(2)),
  };
};

/**
 * Get sales report for a date range
 */
const getSalesReport = async (range) => {
  const now = new Date();
  let startDate, endDate;

  if (range === 'month') {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  } else if (range === 'last_month') {
    startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
  } else {
    startDate = new Date();
    startDate.setDate(startDate.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date();
    endDate.setHours(23, 59, 59, 999);
  }

  const orders = await Order.findAll({
    where: { created_at: { [Op.between]: [startDate, endDate] }, status: 'completed' },
    attributes: ['id', 'total', 'created_at'],
    raw: true,
  });

  let totalRevenue = 0;
  let totalCount = 0;

  if (orders.length > 0) {
    totalRevenue = orders.reduce((sum, o) => sum + parseFloat(o.total), 0);
    totalCount = orders.length;
  } else {
    const bills = await Bill.findAll({
      where: { created_at: { [Op.between]: [startDate, endDate] }, status: 'paid' },
      attributes: ['id', 'total', 'created_at'],
      raw: true,
    });
    totalRevenue = bills.reduce((sum, b) => sum + parseFloat(b.total), 0);
    totalCount = bills.length;
  }

  return {
    range,
    start_date: startDate.toISOString().slice(0, 10),
    end_date: endDate.toISOString().slice(0, 10),
    total_revenue: parseFloat(totalRevenue.toFixed(2)),
    total_bills: totalCount,
    avg_bill: totalCount > 0 ? parseFloat((totalRevenue / totalCount).toFixed(2)) : 0,
  };
};

module.exports = { getDashboardMetrics, getSalesReport };
