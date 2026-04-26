// [MODEL] Product - inventory items
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Product = sequelize.define('Product', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  sku: { type: DataTypes.STRING(60), unique: true, allowNull: false },
  category: { type: DataTypes.STRING(80) },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  cost_price: { type: DataTypes.DECIMAL(10, 2) },
  tax_percent: { type: DataTypes.DECIMAL(5, 2), defaultValue: 0 },
  stock_qty: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  low_stock_threshold: { type: DataTypes.INTEGER, defaultValue: 10 },
  unit: { type: DataTypes.STRING(30), defaultValue: 'piece' },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: 'products',
  timestamps: false,
});

module.exports = Product;
