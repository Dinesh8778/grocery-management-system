// [ROUTES] Bills
const express = require('express');
const router = express.Router();
const { getBills, getBill, createBill, getBillPdf } = require('../controllers/billController');
const auth = require('../middleware/auth');

router.get('/', auth, getBills);
router.get('/:id', auth, getBill);
router.post('/', auth, createBill);
router.get('/:id/pdf', getBillPdf);

module.exports = router;
