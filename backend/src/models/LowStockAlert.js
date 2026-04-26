const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const LowStockAlert = sequelize.define('LowStockAlert', {
  id:            { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  product_id:    { type: DataTypes.INTEGER, allowNull: false },
  product_name:  { type: DataTypes.STRING(150), allowNull: false },
  current_qty:   { type: DataTypes.INTEGER, allowNull: false },
  threshold:     { type: DataTypes.INTEGER, allowNull: false },
  is_resolved:   { type: DataTypes.BOOLEAN, defaultValue: false },
  resolved_at:   { type: DataTypes.DATE },
  po_id:         { type: DataTypes.INTEGER }
}, {
  tableName: 'low_stock_alerts',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = LowStockAlert;
