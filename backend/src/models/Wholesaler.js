const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Wholesaler = sequelize.define('Wholesaler', {
  id:           { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name:         { type: DataTypes.STRING(150), allowNull: false },
  contact_name: { type: DataTypes.STRING(100) },
  phone:        { type: DataTypes.STRING(20), allowNull: false },
  whatsapp:     { type: DataTypes.STRING(20), allowNull: false },
  email:        { type: DataTypes.STRING(150) },
  address:      { type: DataTypes.TEXT },
  is_active:    { type: DataTypes.BOOLEAN, defaultValue: true }
}, { 
  tableName: 'wholesalers', 
  timestamps: true,
  createdAt: 'created_at', 
  updatedAt: false 
});

module.exports = Wholesaler;
