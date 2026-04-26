// [TEST] Bills endpoints
const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/config/db');
const { User, Product, Customer } = require('../src/models');
const bcrypt = require('bcrypt');

let cashierToken;
let testProductId;
let testOutOfStockProductId;

beforeAll(async () => {
  await sequelize.sync({ force: false });

  const cashierHash = await bcrypt.hash('cashier123', 10);
  await User.findOrCreate({
    where: { email: 'cashier@store.com' },
    defaults: { name: 'Cashier', email: 'cashier@store.com', password_hash: cashierHash, role: 'cashier', is_active: true },
  });

  // Create test product with stock
  const [inStock] = await Product.findOrCreate({
    where: { sku: 'BILL-TEST-001' },
    defaults: {
      name: 'Bill Test Product', sku: 'BILL-TEST-001', category: 'Test',
      price: 50.00, cost_price: 30.00, tax_percent: 5, stock_qty: 100, low_stock_threshold: 10, unit: 'piece',
    },
  });
  testProductId = inStock.id;

  // Create out-of-stock product
  const [outOfStock] = await Product.findOrCreate({
    where: { sku: 'BILL-TEST-OOS' },
    defaults: {
      name: 'Out of Stock Product', sku: 'BILL-TEST-OOS', category: 'Test',
      price: 25.00, cost_price: 15.00, tax_percent: 5, stock_qty: 0, low_stock_threshold: 10, unit: 'piece',
    },
  });
  testOutOfStockProductId = outOfStock.id;

  const loginRes = await request(app).post('/api/auth/login').send({ email: 'cashier@store.com', password: 'cashier123' });
  cashierToken = loginRes.body.data.token;
});

afterAll(async () => {
  await sequelize.close();
});

describe('POST /api/bills', () => {
  it('should create bill, return 201, and deduct stock', async () => {
    const productBefore = await Product.findByPk(testProductId);
    const stockBefore = productBefore.stock_qty;

    const res = await request(app)
      .post('/api/bills')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        items: [{ product_id: testProductId, qty: 2 }],
        customer_phone: '+919999999999',
        customer_name: 'Test Customer',
        payment_method: 'cash',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.bill_number).toMatch(/^BILL-/);
    expect(parseFloat(res.body.data.total)).toBeGreaterThan(0);

    // Verify stock was deducted
    const productAfter = await Product.findByPk(testProductId);
    expect(productAfter.stock_qty).toBe(stockBefore - 2);
  });

  it('should return 400 when item is out of stock', async () => {
    const res = await request(app)
      .post('/api/bills')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        items: [{ product_id: testOutOfStockProductId, qty: 1 }],
        payment_method: 'cash',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/insufficient stock/i);
  });

  it('should return 400 when items array is empty', async () => {
    const res = await request(app)
      .post('/api/bills')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ items: [], payment_method: 'cash' });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/bills/:id/pdf', () => {
  it('should return 200 with content-type application/pdf', async () => {
    // First create a bill
    const createRes = await request(app)
      .post('/api/bills')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        items: [{ product_id: testProductId, qty: 1 }],
        payment_method: 'cash',
      });

    expect(createRes.status).toBe(201);
    const billId = createRes.body.data.bill_id;

    // Wait a moment for async PDF generation
    await new Promise((r) => setTimeout(r, 500));

    const pdfRes = await request(app)
      .get(`/api/bills/${billId}/pdf`)
      .set('Authorization', `Bearer ${cashierToken}`);

    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toMatch(/application\/pdf/);
  });
});
