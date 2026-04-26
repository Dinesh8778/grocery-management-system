const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const OrderItem = sequelize.define('OrderItem', {
  id:           { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  order_id:     { type: DataTypes.INTEGER, allowNull: false },
  product_id:   { type: DataTypes.INTEGER },
  product_name: { type: DataTypes.STRING(150), allowNull: false },
  sku:          { type: DataTypes.STRING(60) },
  category:     { type: DataTypes.STRING(80) },
  qty:          { type: DataTypes.INTEGER, allowNull: false },
  unit_price:   { type: DataTypes.DECIMAL(10,2), allowNull: false },
  tax_percent:  { type: DataTypes.DECIMAL(5,2), defaultValue: 0 },
  line_total:   { type: DataTypes.DECIMAL(10,2), allowNull: false }
}, {
  tableName: 'order_items',
  timestamps: false
});

module.exports = OrderItem;
