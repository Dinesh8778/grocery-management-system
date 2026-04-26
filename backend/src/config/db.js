// [DB] Sequelize connection configuration
const { Sequelize } = require('sequelize');
const env = require('./env');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database.sqlite',
  logging: env.nodeEnv === 'development' ? (msg) => console.log(`[DB] ${msg}`) : false,
  define: {
    underscored: false,
    timestamps: false,
  },
});

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('[DB] PostgreSQL connection established successfully.');

    if (env.nodeEnv === 'development') {
      await sequelize.sync();
      console.log('[DB] Models synchronized.');
    }
  } catch (error) {
    console.error('[DB] Unable to connect to the database:', error.message);
    process.exit(1);
  }
};

module.exports = { sequelize, connectDB };
