// [CONTROLLER] Customers - CRUD and bill history
const { Op } = require('sequelize');
const { Customer, Bill, BillItem, Product } = require('../models');
const { success, error } = require('../utils/response');

// GET /api/customers
const getCustomers = async (req, res) => {
  try {
    const { search } = req.query;
    const where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { phone: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const customers = await Customer.findAll({ where, order: [['name', 'ASC']] });
    return success(res, customers, 'Customers retrieved');
  } catch (err) {
    console.error('[CUSTOMERS] getCustomers error:', err.message);
    return error(res, 'Failed to retrieve customers.', 500);
  }
};

// GET /api/customers/:id
const getCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) return error(res, 'Customer not found.', 404);
    return success(res, customer, 'Customer retrieved');
  } catch (err) {
    console.error('[CUSTOMERS] getCustomer error:', err.message);
    return error(res, 'Failed to retrieve customer.', 500);
  }
};

// POST /api/customers
const createCustomer = async (req, res) => {
  try {
    const { name, phone, email, address } = req.body;

    if (!name || !phone) {
      return error(res, 'Name and phone are required.', 400);
    }

    const existing = await Customer.findOne({ where: { phone } });
    if (existing) return error(res, 'Phone number already registered.', 409);

    const customer = await Customer.create({ name, phone, email, address });
    console.log(`[CUSTOMERS] Created customer: ${customer.name} (${customer.phone})`);
    return success(res, customer, 'Customer created', 201);
  } catch (err) {
    console.error('[CUSTOMERS] createCustomer error:', err.message);
    return error(res, 'Failed to create customer.', 500);
  }
};

// PUT /api/customers/:id
const updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) return error(res, 'Customer not found.', 404);

    const { name, phone, email, address } = req.body;

    if (phone && phone !== customer.phone) {
      const existing = await Customer.findOne({ where: { phone } });
      if (existing) return error(res, 'Phone number already in use.', 409);
    }

    await customer.update({
      name: name ?? customer.name,
      phone: phone ?? customer.phone,
      email: email ?? customer.email,
      address: address ?? customer.address,
    });

    return success(res, customer, 'Customer updated');
  } catch (err) {
    console.error('[CUSTOMERS] updateCustomer error:', err.message);
    return error(res, 'Failed to update customer.', 500);
  }
};

// GET /api/customers/:id/bills
const getCustomerBills = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) return error(res, 'Customer not found.', 404);

    const bills = await Bill.findAll({
      where: { customer_id: req.params.id },
      include: [{ model: BillItem, as: 'items' }],
      order: [['created_at', 'DESC']],
    });

    return success(res, { customer, bills }, 'Customer bills retrieved');
  } catch (err) {
    console.error('[CUSTOMERS] getCustomerBills error:', err.message);
    return error(res, 'Failed to retrieve customer bills.', 500);
  }
};

module.exports = { getCustomers, getCustomer, createCustomer, updateCustomer, getCustomerBills };
