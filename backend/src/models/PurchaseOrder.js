const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const PurchaseOrder = sequelize.define('PurchaseOrder', {
  id:            { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  po_number:     { type: DataTypes.STRING(50), unique: true, allowNull: false },
  wholesaler_id: { type: DataTypes.INTEGER, allowNull: false },
  product_id:    { type: DataTypes.INTEGER, allowNull: false },
  product_name:  { type: DataTypes.STRING(150), allowNull: false },
  ordered_qty:   { type: DataTypes.INTEGER, allowNull: false },
  unit_cost:     { type: DataTypes.DECIMAL(10, 2) },
  total_cost:    { type: DataTypes.DECIMAL(10, 2) },
  status:        { type: DataTypes.STRING(20), defaultValue: 'pending' },
  wa_sent:       { type: DataTypes.BOOLEAN, defaultValue: false },
  wa_sent_at:    { type: DataTypes.DATE },
  confirmed_at:  { type: DataTypes.DATE },
  delivered_at:  { type: DataTypes.DATE },
  notes:         { type: DataTypes.TEXT },
  created_by:    { type: DataTypes.INTEGER },
  created_at:    { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at:    { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'purchase_orders',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = PurchaseOrder;
