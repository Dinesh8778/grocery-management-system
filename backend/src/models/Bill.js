// [MODEL] Bill - sales transactions
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Bill = sequelize.define('Bill', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  bill_number: { type: DataTypes.STRING(40), unique: true, allowNull: false },
  customer_id: { type: DataTypes.INTEGER, allowNull: true },
  cashier_id: { type: DataTypes.INTEGER, allowNull: true },
  subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  tax_amount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  discount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  payment_method: { type: DataTypes.STRING(30), defaultValue: 'cash' },
  status: {
    type: DataTypes.STRING(20),
    defaultValue: 'paid',
    validate: { isIn: [['paid', 'refunded']] },
  },
  wa_sent: { type: DataTypes.BOOLEAN, defaultValue: false },
  pdf_path: { type: DataTypes.STRING(255) },
  payment_meta: { type: DataTypes.JSON, defaultValue: {} },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: 'bills',
  timestamps: false,
});

module.exports = Bill;
