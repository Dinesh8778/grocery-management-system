const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

router.get('/low-stock', auth, alertController.getActive);
router.get('/summary', auth, alertController.getSummary);
router.post('/:id/resolve', auth, requireRole('admin'), alertController.resolve);

module.exports = router;
