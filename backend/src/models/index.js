// [MODELS] Index - load all models and define associations
const User = require('./User');
const Product = require('./Product');
const Customer = require('./Customer');
const Bill = require('./Bill');
const BillItem = require('./BillItem');
const Feedback = require('./Feedback');
const Wholesaler = require('./Wholesaler');
const WholesalerProduct = require('./WholesalerProduct');
const PurchaseOrder = require('./PurchaseOrder');
const LowStockAlert = require('./LowStockAlert');
const Order = require('./Order');
const OrderItem = require('./OrderItem');


// User (cashier) hasMany Bills
User.hasMany(Bill, { foreignKey: 'cashier_id', as: 'bills' });
Bill.belongsTo(User, { foreignKey: 'cashier_id', as: 'cashier' });

// Customer hasMany Bills
Customer.hasMany(Bill, { foreignKey: 'customer_id', as: 'bills' });
Bill.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });

// Bill hasMany BillItems
Bill.hasMany(BillItem, { foreignKey: 'bill_id', as: 'items' });
BillItem.belongsTo(Bill, { foreignKey: 'bill_id', as: 'bill' });

// Product hasMany BillItems
Product.hasMany(BillItem, { foreignKey: 'product_id', as: 'billItems' });
BillItem.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

// Bill hasOne Feedback
Bill.hasOne(Feedback, { foreignKey: 'bill_id', as: 'feedback' });
Feedback.belongsTo(Bill, { foreignKey: 'bill_id', as: 'bill' });

// Customer hasMany Feedback
Customer.hasMany(Feedback, { foreignKey: 'customer_id', as: 'feedbacks' });
Feedback.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });

// Add relationships for reorder system
Wholesaler.hasMany(WholesalerProduct, { foreignKey: 'wholesaler_id', as: 'WholesalerProducts' });
WholesalerProduct.belongsTo(Wholesaler, { foreignKey: 'wholesaler_id' });
WholesalerProduct.belongsTo(Product,    { foreignKey: 'product_id' });
Product.hasMany(WholesalerProduct,      { foreignKey: 'product_id', as: 'WholesalerProducts' });

Wholesaler.hasMany(PurchaseOrder,       { foreignKey: 'wholesaler_id', as: 'PurchaseOrders' });
PurchaseOrder.belongsTo(Wholesaler,     { foreignKey: 'wholesaler_id', as: 'Wholesaler' });
PurchaseOrder.belongsTo(Product,        { foreignKey: 'product_id',    as: 'Product' });
PurchaseOrder.belongsTo(User,           { foreignKey: 'created_by',    as: 'CreatedBy' });

LowStockAlert.belongsTo(Product,        { foreignKey: 'product_id', as: 'Product' });
LowStockAlert.belongsTo(PurchaseOrder,  { foreignKey: 'po_id',      as: 'PurchaseOrder' });

// Order associations
Order.hasMany(OrderItem,    { foreignKey: 'order_id',   as: 'OrderItems' });
OrderItem.belongsTo(Order,  { foreignKey: 'order_id' });
OrderItem.belongsTo(Product,{ foreignKey: 'product_id', as: 'Product' });
Order.belongsTo(User,       { foreignKey: 'cashier_id', as: 'Cashier' });
Order.belongsTo(Customer,   { foreignKey: 'customer_id',as: 'Customer' });
Order.belongsTo(Bill,       { foreignKey: 'bill_id',    as: 'Bill' });

module.exports = { User, Product, Customer, Bill, BillItem, Feedback, Wholesaler, WholesalerProduct, PurchaseOrder, LowStockAlert, Order, OrderItem };
