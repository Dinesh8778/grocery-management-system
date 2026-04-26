const router = require('express').Router();
const orderController = require('../controllers/orderController');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

router.post('/preview',       auth, orderController.previewOrder);
router.post('/confirm',       auth, orderController.confirmOrder);
router.get('/',               auth, orderController.list);
router.get('/:id',            auth, orderController.getOne);
router.put('/:id/cancel',     auth, orderController.cancel);
router.post('/:id/resend-whatsapp', auth, orderController.resendWhatsApp);
router.get('/:id/pdf',              orderController.downloadPdf); // no auth — token in query

module.exports = router;
