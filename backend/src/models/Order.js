const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Order = sequelize.define('Order', {
  id:              { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  order_number:    { type: DataTypes.STRING(50), unique: true, allowNull: false },
  bill_id:         { type: DataTypes.INTEGER },
  cashier_id:      { type: DataTypes.INTEGER },
  customer_id:     { type: DataTypes.INTEGER },
  customer_phone:  { type: DataTypes.STRING(20) },
  customer_name:   { type: DataTypes.STRING(100) },
  subtotal:        { type: DataTypes.DECIMAL(10,2), allowNull: false },
  tax_amount:      { type: DataTypes.DECIMAL(10,2), defaultValue: 0 },
  discount:        { type: DataTypes.DECIMAL(10,2), defaultValue: 0 },
  total:           { type: DataTypes.DECIMAL(10,2), allowNull: false },
  amount_paid:     { type: DataTypes.DECIMAL(10,2) },
  change_returned: { type: DataTypes.DECIMAL(10,2), defaultValue: 0 },
  payment_method:  { type: DataTypes.STRING(30), defaultValue: 'cash' },
  status:          { type: DataTypes.STRING(20), defaultValue: 'pending' },
  pdf_path:        { type: DataTypes.STRING(255) },
  wa_sent:         { type: DataTypes.BOOLEAN, defaultValue: false },
  whatsapp_status: { type: DataTypes.STRING(20), defaultValue: 'pending' },
  message_sent_at: { type: DataTypes.DATE },
  notes:           { type: DataTypes.TEXT }
}, {
  tableName: 'orders',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = Order;
