// [ROUTES] Customers
const express = require('express');
const router = express.Router();
const { getCustomers, getCustomer, createCustomer, updateCustomer, getCustomerBills } = require('../controllers/customerController');
const auth = require('../middleware/auth');

router.get('/', auth, getCustomers);
router.get('/:id', auth, getCustomer);
router.post('/', auth, createCustomer);
router.put('/:id', auth, updateCustomer);
router.get('/:id/bills', auth, getCustomerBills);

module.exports = router;
