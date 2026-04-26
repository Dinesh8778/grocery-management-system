const { Op } = require('sequelize');
const { Wholesaler, WholesalerProduct, Product } = require('../models');
const { success, error } = require('../utils/response');

exports.list = async (req, res) => {
  try {
    const { search, active } = req.query;
    const where = {};
    if (active === 'true') where.is_active = true;
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { phone: { [Op.iLike]: `%${search}%` } }
      ];
    }
    const wholesalers = await Wholesaler.findAll({ where, order: [['name', 'ASC']] });
    return success(res, wholesalers, 'Wholesalers retrieved');
  } catch (err) {
    return error(res, 'Failed to fetch wholesalers.', 500);
  }
};

exports.getOne = async (req, res) => {
  try {
    const wholesaler = await Wholesaler.findByPk(req.params.id, {
      include: [{
        model: WholesalerProduct,
        as: 'WholesalerProducts',
        include: [{ model: Product }]
      }]
    });
    if (!wholesaler) return error(res, 'Not found', 404);
    return success(res, wholesaler, 'Wholesaler retrieved');
  } catch (err) {
    return error(res, 'Failed to fetch wholesaler.', 500);
  }
};

exports.create = async (req, res) => {
  try {
    const w = await Wholesaler.create(req.body);
    return success(res, w, 'Created successfully', 201);
  } catch (err) {
    return error(res, 'Failed to create.', 500);
  }
};

exports.update = async (req, res) => {
  try {
    const w = await Wholesaler.findByPk(req.params.id);
    if (!w) return error(res, 'Not found', 404);
    await w.update(req.body);
    return success(res, w, 'Updated successfully');
  } catch (err) {
    return error(res, 'Failed to update.', 500);
  }
};

exports.remove = async (req, res) => {
  try {
    const w = await Wholesaler.findByPk(req.params.id);
    if (!w) return error(res, 'Not found', 404);
    await w.update({ is_active: false });
    return success(res, null, 'Soft deleted successfully');
  } catch (err) {
    return error(res, 'Failed to delete.', 500);
  }
};

exports.linkProduct = async (req, res) => {
  try {
    const { product_id, unit_cost, min_order_qty } = req.body;
    const wp = await WholesalerProduct.create({
      wholesaler_id: req.params.id,
      product_id,
      unit_cost,
      min_order_qty
    });
    return success(res, wp, 'Product linked successfully', 201);
  } catch (err) {
    return error(res, 'Failed to link product.', 500);
  }
};

exports.unlinkProduct = async (req, res) => {
  try {
    const wp = await WholesalerProduct.findOne({
      where: { wholesaler_id: req.params.id, product_id: req.params.pid }
    });
    if (!wp) return error(res, 'Link not found', 404);
    await wp.destroy();
    return success(res, null, 'Unlinked successfully');
  } catch (err) {
    return error(res, 'Failed to unlink.', 500);
  }
};
