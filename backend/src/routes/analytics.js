// [ROUTES] Analytics
const express = require('express');
const router = express.Router();
const { getDashboard, getSalesReport } = require('../controllers/analyticsController');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

router.get('/dashboard', auth, requireRole('admin'), getDashboard);
router.get('/sales', auth, requireRole('admin'), getSalesReport);

module.exports = router;
