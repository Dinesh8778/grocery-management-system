// [SERVER] Entry point - starts Express server
require('./src/config/env'); // Load env vars first
const app = require('./src/app');
const { connectDB } = require('./src/config/db');
const env = require('./src/config/env');
const fs = require('fs');
const path = require('path');

const fse = require('fs-extra');

// Ensure upload directories exist
const DIRS = [
  path.join(__dirname, 'uploads'),
  path.join(__dirname, 'uploads/invoices'),
];
DIRS.forEach(dir => {
  fse.ensureDirSync(dir);
  console.log('[STARTUP] Directory ready:', dir);
});

const startServer = async () => {
  await connectDB();

  app.listen(env.port, () => {
    console.log(`[SERVER] 🚀 Grocery Management API running on port ${env.port}`);
    console.log(`[SERVER] Environment: ${env.nodeEnv}`);
    console.log(`[SERVER] WhatsApp mode: ${env.whatsapp.mode}`);
    console.log(`[SERVER] Health check: http://localhost:${env.port}/health`);
  });
};

startServer().catch((err) => {
  console.error('[SERVER] Failed to start:', err.message);
  process.exit(1);
});
