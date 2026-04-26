const bcrypt = require('bcrypt');
const { User } = require('../src/models');
const { sequelize } = require('../src/config/db');

async function seedUsers() {
  try {
    await sequelize.authenticate();
    console.log('[SEED] DB connected');

    const adminHash    = await bcrypt.hash('admin123', 10);
    const cashierHash  = await bcrypt.hash('cashier123', 10);

    // Using UPSERT requires sqlite compatibility. Using findOrCreate or updating instead.
    const [admin, createdAdmin] = await User.findOrCreate({
      where: { email: 'admin@store.com' },
      defaults: {
        name: 'Admin User',
        password_hash: adminHash,
        role: 'admin',
        is_active: true
      }
    });
    if (!createdAdmin) {
       await admin.update({ password_hash: adminHash });
    }

    const [cashier, createdCashier] = await User.findOrCreate({
      where: { email: 'cashier@store.com' },
      defaults: {
        name: 'Cashier User',
        password_hash: cashierHash,
        role: 'cashier',
        is_active: true
      }
    });
    if (!createdCashier) {
        await cashier.update({ password_hash: cashierHash });
    }

    console.log('[SEED] Users seeded successfully');
    console.log('[SEED] admin@store.com    / admin123');
    console.log('[SEED] cashier@store.com  / cashier123');
    process.exit(0);
  } catch (err) {
    console.error('[SEED] Error:', err);
    process.exit(1);
  }
}

seedUsers();
