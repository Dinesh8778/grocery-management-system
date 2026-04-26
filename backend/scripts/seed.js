// [SCRIPT] Database seeder - run with: node scripts/seed.js
require('../src/config/env');
const bcrypt = require('bcrypt');
const { sequelize, connectDB } = require('../src/config/db');
const { User, Product, Customer, Bill, BillItem, Feedback } = require('../src/models');

const seed = async () => {
  await connectDB();

  console.log('[SEED] Starting database seed...');

  // Hash passwords
  const adminHash = await bcrypt.hash('admin123', 10);
  const cashierHash = await bcrypt.hash('cashier123', 10);

  // Users
  const [admin] = await User.findOrCreate({
    where: { email: 'admin@store.com' },
    defaults: { name: 'Admin User', email: 'admin@store.com', password_hash: adminHash, role: 'admin', is_active: true },
  });

  const [cashier] = await User.findOrCreate({
    where: { email: 'cashier@store.com' },
    defaults: { name: 'Cashier Rahul', email: 'cashier@store.com', password_hash: cashierHash, role: 'cashier', is_active: true },
  });

  console.log('[SEED] Users created');

  // Products
  const productData = [
    { name: 'Milk 1L',         sku: 'DAIRY-001', category: 'Dairy',     price: 55.00,  cost_price: 42.00,  tax_percent: 5.00,  stock_qty: 50, low_stock_threshold: 10, unit: 'litre' },
    { name: 'Butter 500g',     sku: 'DAIRY-002', category: 'Dairy',     price: 220.00, cost_price: 175.00, tax_percent: 5.00,  stock_qty: 30, low_stock_threshold: 8,  unit: 'pack' },
    { name: 'Paneer 200g',     sku: 'DAIRY-003', category: 'Dairy',     price: 80.00,  cost_price: 60.00,  tax_percent: 5.00,  stock_qty: 7,  low_stock_threshold: 10, unit: 'pack' },
    { name: 'Curd 400g',       sku: 'DAIRY-004', category: 'Dairy',     price: 45.00,  cost_price: 32.00,  tax_percent: 5.00,  stock_qty: 40, low_stock_threshold: 10, unit: 'pack' },
    { name: 'Mango Juice 1L',  sku: 'BEV-001',   category: 'Beverages', price: 95.00,  cost_price: 68.00,  tax_percent: 12.00, stock_qty: 25, low_stock_threshold: 10, unit: 'bottle' },
    { name: 'Water 1L',        sku: 'BEV-002',   category: 'Beverages', price: 20.00,  cost_price: 12.00,  tax_percent: 12.00, stock_qty: 80, low_stock_threshold: 15, unit: 'bottle' },
    { name: 'Tea 250g',        sku: 'BEV-003',   category: 'Beverages', price: 130.00, cost_price: 95.00,  tax_percent: 12.00, stock_qty: 5,  low_stock_threshold: 10, unit: 'pack' },
    { name: 'Rice 5kg',        sku: 'GRAIN-001', category: 'Grains',    price: 320.00, cost_price: 260.00, tax_percent: 5.00,  stock_qty: 20, low_stock_threshold: 8,  unit: 'bag' },
    { name: 'Wheat Flour 5kg', sku: 'GRAIN-002', category: 'Grains',    price: 280.00, cost_price: 220.00, tax_percent: 5.00,  stock_qty: 18, low_stock_threshold: 8,  unit: 'bag' },
    { name: 'Poha 500g',       sku: 'GRAIN-003', category: 'Grains',    price: 65.00,  cost_price: 48.00,  tax_percent: 5.00,  stock_qty: 35, low_stock_threshold: 10, unit: 'pack' },
    { name: 'Biscuits 200g',   sku: 'SNACK-001', category: 'Snacks',    price: 35.00,  cost_price: 22.00,  tax_percent: 12.00, stock_qty: 60, low_stock_threshold: 15, unit: 'pack' },
    { name: 'Chips 150g',      sku: 'SNACK-002', category: 'Snacks',    price: 20.00,  cost_price: 12.00,  tax_percent: 12.00, stock_qty: 8,  low_stock_threshold: 10, unit: 'pack' },
    { name: 'Namkeen 400g',    sku: 'SNACK-003', category: 'Snacks',    price: 75.00,  cost_price: 52.00,  tax_percent: 12.00, stock_qty: 45, low_stock_threshold: 10, unit: 'pack' },
    { name: 'Dish Soap 500ml', sku: 'CLEAN-001', category: 'Cleaning',  price: 85.00,  cost_price: 58.00,  tax_percent: 18.00, stock_qty: 30, low_stock_threshold: 8,  unit: 'bottle' },
    { name: 'Detergent 1kg',   sku: 'CLEAN-002', category: 'Cleaning',  price: 175.00, cost_price: 130.00, tax_percent: 18.00, stock_qty: 22, low_stock_threshold: 8,  unit: 'pack' },
  ];

  const products = {};
  for (const pd of productData) {
    const [p] = await Product.findOrCreate({ where: { sku: pd.sku }, defaults: pd });
    products[pd.sku] = p;
  }
  console.log('[SEED] Products created');

  // Customers
  const customerData = [
    { name: 'Priya Sharma',  phone: '+919876543210', email: 'priya.sharma@email.com',  address: '12 MG Road, Bangalore, Karnataka 560001' },
    { name: 'Rahul Verma',   phone: '+919845123456', email: 'rahul.verma@email.com',   address: '45 Nehru Street, Chennai, Tamil Nadu 600001' },
    { name: 'Anita Patel',   phone: '+919712345678', email: 'anita.patel@email.com',   address: '78 Gandhi Nagar, Ahmedabad, Gujarat 380001' },
    { name: 'Suresh Kumar',  phone: '+919654321098', email: 'suresh.kumar@email.com',  address: '23 Lal Bagh, Lucknow, Uttar Pradesh 226001' },
    { name: 'Meena Reddy',   phone: '+919567890123', email: 'meena.reddy@email.com',   address: '56 Banjara Hills, Hyderabad, Telangana 500034' },
  ];

  const customers = {};
  for (const cd of customerData) {
    const [c] = await Customer.findOrCreate({ where: { phone: cd.phone }, defaults: cd });
    customers[cd.phone] = c;
  }
  console.log('[SEED] Customers created');

  // Bills
  const billsData = [
    {
      bill_number: 'BILL-20260420-0001',
      customer: customers['+919876543210'],
      cashier: admin,
      items: [
        { product: products['DAIRY-001'], qty: 2 },
        { product: products['DAIRY-002'], qty: 1 },
        { product: products['GRAIN-001'], qty: 1 },
      ],
      payment_method: 'cash',
    },
    {
      bill_number: 'BILL-20260421-0001',
      customer: customers['+919845123456'],
      cashier: cashier,
      items: [
        { product: products['BEV-001'],   qty: 2 },
        { product: products['GRAIN-002'], qty: 1 },
        { product: products['SNACK-001'], qty: 3 },
      ],
      payment_method: 'upi',
      discount: 20,
    },
    {
      bill_number: 'BILL-20260422-0001',
      customer: customers['+919712345678'],
      cashier: cashier,
      items: [
        { product: products['DAIRY-004'], qty: 2 },
        { product: products['SNACK-002'], qty: 2 },
        { product: products['CLEAN-001'], qty: 1 },
      ],
      payment_method: 'card',
    },
  ];

  const createdBills = [];
  for (const bd of billsData) {
    const existing = await Bill.findOne({ where: { bill_number: bd.bill_number } });
    if (existing) { createdBills.push(existing); continue; }

    let subtotal = 0, tax_amount = 0;
    const itemsToCreate = [];

    for (const item of bd.items) {
      const lineBase = parseFloat(item.product.price) * item.qty;
      const lineTax = (lineBase * parseFloat(item.product.tax_percent)) / 100;
      subtotal += lineBase;
      tax_amount += lineTax;
      itemsToCreate.push({
        product_id: item.product.id,
        product_name: item.product.name,
        qty: item.qty,
        unit_price: parseFloat(item.product.price),
        tax_percent: parseFloat(item.product.tax_percent),
        line_total: parseFloat((lineBase + lineTax).toFixed(2)),
      });
    }

    const discount = bd.discount || 0;
    const total = parseFloat((subtotal + tax_amount - discount).toFixed(2));

    const bill = await Bill.create({
      bill_number: bd.bill_number,
      customer_id: bd.customer.id,
      cashier_id: bd.cashier.id,
      subtotal: parseFloat(subtotal.toFixed(2)),
      tax_amount: parseFloat(tax_amount.toFixed(2)),
      discount,
      total,
      payment_method: bd.payment_method,
      status: 'paid',
      wa_sent: true,
    });

    for (const item of itemsToCreate) {
      await BillItem.create({ ...item, bill_id: bill.id });
    }

    createdBills.push(bill);
  }
  console.log('[SEED] Bills created');

  // Feedback
  const feedbackData = [
    { bill: createdBills[0], rating: 5, comment: 'Excellent service! Very fresh products and quick billing.' },
    { bill: createdBills[1], rating: 4, comment: 'Good experience overall. Would appreciate more variety in beverages.' },
    { bill: createdBills[2], rating: 3, comment: 'Average experience. Checkout was a bit slow today.' },
  ];

  for (const fd of feedbackData) {
    await Feedback.findOrCreate({
      where: { bill_id: fd.bill.id },
      defaults: {
        bill_id: fd.bill.id,
        customer_id: fd.bill.customer_id,
        rating: fd.rating,
        comment: fd.comment,
      },
    });
  }
  console.log('[SEED] Feedback created');

  console.log('[SEED] ✅ Database seeded successfully!');
  console.log('[SEED] Login credentials:');
  console.log('[SEED]   Admin:   admin@store.com / admin123');
  console.log('[SEED]   Cashier: cashier@store.com / cashier123');

  await sequelize.close();
  process.exit(0);
};

seed().catch((err) => {
  console.error('[SEED] Error:', err.message);
  process.exit(1);
});
