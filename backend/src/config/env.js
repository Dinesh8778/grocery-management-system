// [CONFIG] Environment variable loader and validator
require('dotenv').config();

const required = ['JWT_SECRET', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];

required.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`[CONFIG] Warning: Missing env var ${key}`);
  }
});

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    name: process.env.DB_NAME || 'grocery_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'fallback_secret_change_in_production',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },

  store: {
    name: process.env.STORE_NAME || 'Fresh Mart',
    address: process.env.STORE_ADDRESS || '123 Main Street, City',
    phone: process.env.STORE_PHONE || '+91 9876543210',
    gst: process.env.STORE_GST || '22AAAAA0000A1Z5',
  },

  whatsapp: {
    mode: process.env.WA_MODE || 'mock',
    phoneNumberId: process.env.WA_PHONE_NUMBER_ID || '',
    accessToken: process.env.WA_ACCESS_TOKEN || '',
    feedbackBaseUrl: process.env.WA_FEEDBACK_BASE_URL || 'http://localhost:3000/feedback',
  },

  uploadDir: process.env.UPLOAD_DIR || './uploads',
};
