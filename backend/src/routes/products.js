// [ROUTES] Products
const express = require('express');
const router = express.Router();
const { getProducts, getProduct, createProduct, updateProduct, deleteProduct } = require('../controllers/productController');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

router.get('/', auth, getProducts);
router.get('/:id', auth, getProduct);
router.post('/', auth, requireRole('admin'), createProduct);
router.put('/:id', auth, requireRole('admin'), updateProduct);
router.delete('/:id', auth, requireRole('admin'), deleteProduct);

module.exports = router;
