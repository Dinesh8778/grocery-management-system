// [CONTROLLER] Products - full CRUD with inventory management
const { Op } = require('sequelize');
const { Product } = require('../models');
const { success, error } = require('../utils/response');
const reorderService = require('../services/reorderService');

// GET /api/products
const getProducts = async (req, res) => {
  try {
    const { search, category, low_stock } = req.query;
    const where = { is_active: true };

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { sku: { [Op.iLike]: `%${search}%` } },
      ];
    }

    if (category) {
      where.category = { [Op.iLike]: `%${category}%` };
    }

    const products = await Product.findAll({ where, order: [['name', 'ASC']] });

    // Filter low stock in JS (avoids cross-column SQL comparison complexity)
    let result = products;
    if (low_stock === 'true') {
      result = products.filter((p) => p.stock_qty <= p.low_stock_threshold);
    }

    return success(res, result, 'Products retrieved');
  } catch (err) {
    console.error('[PRODUCTS] getProducts error:', err.message);
    return error(res, 'Failed to retrieve products.', 500);
  }
};

// GET /api/products/:id
const getProduct = async (req, res) => {
  try {
    const product = await Product.findOne({
      where: { id: req.params.id, is_active: true },
    });

    if (!product) return error(res, 'Product not found.', 404);

    return success(res, product, 'Product retrieved');
  } catch (err) {
    console.error('[PRODUCTS] getProduct error:', err.message);
    return error(res, 'Failed to retrieve product.', 500);
  }
};

// POST /api/products (admin only)
const createProduct = async (req, res) => {
  try {
    const { name, sku, category, price, cost_price, tax_percent, stock_qty, low_stock_threshold, unit } = req.body;

    if (!name || !sku || !price) {
      return error(res, 'Name, SKU, and price are required.', 400);
    }

    const existing = await Product.findOne({ where: { sku } });
    if (existing) return error(res, 'SKU already exists.', 409);

    const product = await Product.create({
      name, sku, category, price, cost_price, tax_percent: tax_percent || 0,
      stock_qty: stock_qty || 0, low_stock_threshold: low_stock_threshold || 10,
      unit: unit || 'piece',
    });

    console.log(`[PRODUCTS] Created product: ${product.name} (SKU: ${product.sku})`);
    return success(res, product, 'Product created', 201);
  } catch (err) {
    console.error('[PRODUCTS] createProduct error:', err.message);
    return error(res, 'Failed to create product.', 500);
  }
};

// PUT /api/products/:id (admin only)
const updateProduct = async (req, res) => {
  try {
    const product = await Product.findOne({ where: { id: req.params.id, is_active: true } });
    if (!product) return error(res, 'Product not found.', 404);

    const { name, sku, category, price, cost_price, tax_percent, stock_qty, low_stock_threshold, unit } = req.body;

    if (sku && sku !== product.sku) {
      const existing = await Product.findOne({ where: { sku } });
      if (existing) return error(res, 'SKU already in use.', 409);
    }

    await product.update({
      name: name ?? product.name,
      sku: sku ?? product.sku,
      category: category ?? product.category,
      price: price ?? product.price,
      cost_price: cost_price ?? product.cost_price,
      tax_percent: tax_percent ?? product.tax_percent,
      stock_qty: stock_qty ?? product.stock_qty,
      low_stock_threshold: low_stock_threshold ?? product.low_stock_threshold,
      unit: unit ?? product.unit,
    });

    if (product.stock_qty <= product.low_stock_threshold) {
      reorderService.checkAndTriggerAlerts([product.id])
        .catch(err => console.error('[REORDER-CHECK]', err.message));
    }

    console.log(`[PRODUCTS] Updated product: ${product.name}`);
    return success(res, product, 'Product updated');
  } catch (err) {
    console.error('[PRODUCTS] updateProduct error:', err.message);
    return error(res, 'Failed to update product.', 500);
  }
};

// DELETE /api/products/:id (admin only — soft delete)
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOne({ where: { id: req.params.id, is_active: true } });
    if (!product) return error(res, 'Product not found.', 404);

    await product.update({ is_active: false });

    console.log(`[PRODUCTS] Soft-deleted product: ${product.name}`);
    return success(res, null, 'Product deleted');
  } catch (err) {
    console.error('[PRODUCTS] deleteProduct error:', err.message);
    return error(res, 'Failed to delete product.', 500);
  }
};

module.exports = { getProducts, getProduct, createProduct, updateProduct, deleteProduct };
