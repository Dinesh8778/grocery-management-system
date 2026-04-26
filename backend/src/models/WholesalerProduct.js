const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const WholesalerProduct = sequelize.define('WholesalerProduct', {
  id:            { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  wholesaler_id: { type: DataTypes.INTEGER, allowNull: false },
  product_id:    { type: DataTypes.INTEGER, allowNull: false },
  unit_cost:     { type: DataTypes.DECIMAL(10, 2) },
  min_order_qty: { type: DataTypes.INTEGER, defaultValue: 10 },
  lead_days:     { type: DataTypes.INTEGER, defaultValue: 2 }
}, {
  tableName: 'wholesaler_products',
  timestamps: false
});

module.exports = WholesalerProduct;
