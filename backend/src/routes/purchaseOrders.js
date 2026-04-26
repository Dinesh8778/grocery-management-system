const express = require('express');
const router = express.Router();
const purchaseOrderController = require('../controllers/purchaseOrderController');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

router.get('/', auth, purchaseOrderController.list);
router.get('/:id', auth, purchaseOrderController.getOne);
router.post('/', auth, requireRole('admin', 'cashier'), purchaseOrderController.create);
router.put('/:id/status', auth, requireRole('admin'), purchaseOrderController.updateStatus);
router.post('/:id/resend-wa', auth, requireRole('admin'), purchaseOrderController.resendWA);

module.exports = router;
