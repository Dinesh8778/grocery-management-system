// [ROUTES] WhatsApp
const express = require('express');
const router = express.Router();
const { sendBill, sendFeedbackRequest, getLogs } = require('../controllers/whatsappController');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

router.post('/send-bill', auth, sendBill);
router.post('/send-feedback', auth, sendFeedbackRequest);
router.get('/logs', auth, requireRole('admin'), getLogs);

module.exports = router;
