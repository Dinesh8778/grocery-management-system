// [TEST] Products endpoints
const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/config/db');
const { User, Product } = require('../src/models');
const bcrypt = require('bcrypt');

let adminToken;
let cashierToken;

beforeAll(async () => {
  await sequelize.sync({ force: false });

  const adminHash = await bcrypt.hash('admin123', 10);
  const cashierHash = await bcrypt.hash('cashier123', 10);

  await User.findOrCreate({
    where: { email: 'admin@store.com' },
    defaults: { name: 'Admin', email: 'admin@store.com', password_hash: adminHash, role: 'admin', is_active: true },
  });

  await User.findOrCreate({
    where: { email: 'cashier@store.com' },
    defaults: { name: 'Cashier', email: 'cashier@store.com', password_hash: cashierHash, role: 'cashier', is_active: true },
  });

  // Seed a test product with low stock
  await Product.findOrCreate({
    where: { sku: 'TEST-LOW-001' },
    defaults: {
      name: 'Low Stock Test Item', sku: 'TEST-LOW-001', category: 'Test',
      price: 10.00, cost_price: 5.00, tax_percent: 5, stock_qty: 3, low_stock_threshold: 10, unit: 'piece',
    },
  });

  const adminLogin = await request(app).post('/api/auth/login').send({ email: 'admin@store.com', password: 'admin123' });
  adminToken = adminLogin.body.data.token;

  const cashierLogin = await request(app).post('/api/auth/login').send({ email: 'cashier@store.com', password: 'cashier123' });
  cashierToken = cashierLogin.body.data.token;
});

afterAll(async () => {
  await sequelize.close();
});

describe('GET /api/products', () => {
  it('should return 200 and array of products', async () => {
    const res = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('should return only low stock products when ?low_stock=true', async () => {
    const res = await request(app)
      .get('/api/products?low_stock=true')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const products = res.body.data;
    products.forEach((p) => {
      expect(p.stock_qty).toBeLessThanOrEqual(p.low_stock_threshold);
    });
  });

  it('should return 401 without token', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/products', () => {
  it('should return 403 when cashier tries to create product', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ name: 'Test Product', sku: 'TEST-CASHIER-001', price: 50 });

    expect(res.status).toBe(403);
  });

  it('should return 201 when admin creates product', async () => {
    const sku = `TEST-ADMIN-${Date.now()}`;
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Admin Test Product',
        sku,
        category: 'Test',
        price: 99.99,
        cost_price: 60.00,
        tax_percent: 12,
        stock_qty: 50,
        unit: 'piece',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.sku).toBe(sku);
  });

  it('should return 400 when required fields are missing', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Missing SKU Product' });

    expect(res.status).toBe(400);
  });
});
