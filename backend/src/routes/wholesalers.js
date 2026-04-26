const express = require('express');
const router = express.Router();
const wholesalerController = require('../controllers/wholesalerController');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

router.get('/', auth, wholesalerController.list);
router.get('/:id', auth, wholesalerController.getOne);
router.post('/', auth, requireRole('admin'), wholesalerController.create);
router.put('/:id', auth, requireRole('admin'), wholesalerController.update);
router.delete('/:id', auth, requireRole('admin'), wholesalerController.remove);
router.post('/:id/products', auth, requireRole('admin'), wholesalerController.linkProduct);
router.delete('/:id/products/:pid', auth, requireRole('admin'), wholesalerController.unlinkProduct);

module.exports = router;
