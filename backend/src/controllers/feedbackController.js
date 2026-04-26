// [CONTROLLER] Feedback - customer ratings and comments
const { Op } = require('sequelize');
const { Feedback, Customer, Bill } = require('../models');
const { sequelize } = require('../config/db');
const { success, error } = require('../utils/response');

// GET /api/feedback (admin)
const getFeedback = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const { count, rows } = await Feedback.findAndCountAll({
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
        { model: Bill, as: 'bill', attributes: ['id', 'bill_number', 'total'] },
      ],
      order: [['created_at', 'DESC']],
      limit,
      offset,
    });

    return success(res, {
      feedback: rows,
      pagination: { total: count, page, limit, pages: Math.ceil(count / limit) },
    }, 'Feedback retrieved');
  } catch (err) {
    console.error('[FEEDBACK] getFeedback error:', err.message);
    return error(res, 'Failed to retrieve feedback.', 500);
  }
};

// POST /api/feedback
const submitFeedback = async (req, res) => {
  try {
    const { bill_id, customer_id, rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return error(res, 'Rating must be between 1 and 5.', 400);
    }

    // Check if feedback already exists for this bill
    if (bill_id) {
      const existing = await Feedback.findOne({ where: { bill_id } });
      if (existing) return error(res, 'Feedback already submitted for this bill.', 409);
    }

    const feedback = await Feedback.create({ bill_id, customer_id, rating, comment });
    console.log(`[FEEDBACK] New feedback: rating=${rating} for bill_id=${bill_id}`);
    return success(res, feedback, 'Feedback submitted', 201);
  } catch (err) {
    console.error('[FEEDBACK] submitFeedback error:', err.message);
    return error(res, 'Failed to submit feedback.', 500);
  }
};

// GET /api/feedback/stats
const getFeedbackStats = async (req, res) => {
  try {
    const stats = await Feedback.findOne({
      attributes: [
        [sequelize.fn('AVG', sequelize.col('rating')), 'avg_rating'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'total_count'],
      ],
      raw: true,
    });

    // Rating distribution: count per star (1-5)
    const distribution = await Feedback.findAll({
      attributes: [
        'rating',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: ['rating'],
      order: [['rating', 'ASC']],
      raw: true,
    });

    const ratingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    distribution.forEach((d) => {
      ratingDist[d.rating] = parseInt(d.count, 10);
    });

    return success(res, {
      avg_rating: parseFloat(stats.avg_rating || 0).toFixed(1),
      total_count: parseInt(stats.total_count, 10),
      rating_distribution: ratingDist,
    }, 'Feedback stats retrieved');
  } catch (err) {
    console.error('[FEEDBACK] getFeedbackStats error:', err.message);
    return error(res, 'Failed to retrieve feedback stats.', 500);
  }
};

module.exports = { getFeedback, submitFeedback, getFeedbackStats };
