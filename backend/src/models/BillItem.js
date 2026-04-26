// [MODEL] BillItem - line items within a bill
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const BillItem = sequelize.define('BillItem', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  bill_id: { type: DataTypes.INTEGER, allowNull: false },
  product_id: { type: DataTypes.INTEGER, allowNull: true },
  product_name: { type: DataTypes.STRING(150), allowNull: false },
  qty: { type: DataTypes.INTEGER, allowNull: false },
  unit_price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  tax_percent: { type: DataTypes.DECIMAL(5, 2), defaultValue: 0 },
  line_total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
}, {
  tableName: 'bill_items',
  timestamps: false,
});

module.exports = BillItem;
