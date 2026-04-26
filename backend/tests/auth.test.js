// [TEST] Auth endpoints
const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/config/db');
const { User } = require('../src/models');
const bcrypt = require('bcrypt');

let adminToken;

beforeAll(async () => {
  await sequelize.sync({ force: false });

  // Ensure test user exists
  const hash = await bcrypt.hash('admin123', 10);
  await User.findOrCreate({
    where: { email: 'admin@store.com' },
    defaults: { name: 'Admin User', email: 'admin@store.com', password_hash: hash, role: 'admin', is_active: true },
  });
});

afterAll(async () => {
  await sequelize.close();
});

describe('POST /api/auth/login', () => {
  it('should return 200 and token with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@store.com', password: 'admin123' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe('admin');
    adminToken = res.body.data.token;
  });

  it('should return 401 with wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@store.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should return 401 with non-existent email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@store.com', password: 'admin123' });

    expect(res.status).toBe(401);
  });

  it('should return 400 when fields are missing', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@store.com' });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  it('should return 200 and current user with valid token', async () => {
    if (!adminToken) {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@store.com', password: 'admin123' });
      adminToken = loginRes.body.data.token;
    }

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('admin@store.com');
    expect(res.body.data.password_hash).toBeUndefined();
  });

  it('should return 401 with no token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('should return 401 with invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalidtoken123');
    expect(res.status).toBe(401);
  });
});
