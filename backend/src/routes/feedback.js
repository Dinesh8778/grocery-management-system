// [ROUTES] Feedback
const express = require('express');
const router = express.Router();
const { getFeedback, submitFeedback, getFeedbackStats } = require('../controllers/feedbackController');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

router.get('/', auth, requireRole('admin'), getFeedback);
router.post('/', submitFeedback); // Public - customers submit via link
router.get('/stats', auth, getFeedbackStats);

module.exports = router;
