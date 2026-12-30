const { Sequelize, DataTypes } = require('sequelize');
const { db } = require('./config');

const sequelize = new Sequelize(db.name, db.user, db.password, {
    host: db.host,
    port: db.port,
    dialect: 'mysql',
    // MySQL 8 password login needs this without TLS. Safe only on a private network
    // such as Docker Compose; use TLS instead if the database is on another host.
    dialectOptions: { allowPublicKeyRetrieval: true },
    logging: false,
    define: { underscored: true },
});

const Category = sequelize.define('category', {
    name: { type: DataTypes.STRING(80), allowNull: false },
    slug: { type: DataTypes.STRING(100), allowNull: false, unique: 'category_slug' },
    description: { type: DataTypes.STRING(300), allowNull: false, defaultValue: '' },
    image: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '' },
});

const Product = sequelize.define('product', {
    name: { type: DataTypes.STRING(120), allowNull: false },
    slug: { type: DataTypes.STRING(140), allowNull: false, unique: 'product_slug' },
    metaTitle: { type: DataTypes.STRING(70), allowNull: false, defaultValue: '' },
    metaDescription: { type: DataTypes.STRING(160), allowNull: false, defaultValue: '' },
    description: { type: DataTypes.TEXT, allowNull: false },
    price: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    compareAtPrice: { type: DataTypes.INTEGER.UNSIGNED },
    stock: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    image: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '' },
    featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, {
    indexes: [{ fields: ['category_id'] }, { fields: ['active', 'featured'] }],
});

const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const Order = sequelize.define('order', {
    orderNumber: { type: DataTypes.STRING(20), allowNull: false, unique: 'order_number' },
    customerName: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(150), allowNull: false },
    phone: { type: DataTypes.STRING(30), allowNull: false },
    address: { type: DataTypes.STRING(300), allowNull: false },
    city: { type: DataTypes.STRING(80), allowNull: false },
    notes: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '' },
    status: { type: DataTypes.ENUM(...ORDER_STATUSES), allowNull: false, defaultValue: 'pending' },
    paymentMethod: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'cod' },
    subtotal: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    shipping: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    total: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
}, {
    indexes: [{ fields: ['status'] }, { fields: ['created_at'] }],
});

// Name and price are copied so old orders stay correct after a product changes.
const OrderItem = sequelize.define('orderItem', {
    name: { type: DataTypes.STRING(120), allowNull: false },
    price: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    quantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
}, { timestamps: false });

const ContactMessage = sequelize.define('contactMessage', {
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(150), allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
}, { indexes: [{ fields: ['created_at'] }] });

Category.hasMany(Product, { foreignKey: { name: 'categoryId', allowNull: false }, onDelete: 'RESTRICT' });
Product.belongsTo(Category, { foreignKey: { name: 'categoryId', allowNull: false }, onDelete: 'RESTRICT' });
Order.hasMany(OrderItem, { as: 'items', foreignKey: { name: 'orderId', allowNull: false }, onDelete: 'CASCADE' });
OrderItem.belongsTo(Product, { foreignKey: 'productId', onDelete: 'SET NULL' });

// Store-wide options the admin can change.
const Setting = sequelize.define('setting', {
    key: { type: DataTypes.STRING(40), primaryKey: true },
    value: { type: DataTypes.STRING(100), allowNull: false },
});

const THEME_COLORS = ['pine', 'ocean', 'plum', 'clay', 'graphite'];

module.exports = { sequelize, Category, Product, Order, OrderItem, ContactMessage, Setting, ORDER_STATUSES, THEME_COLORS };
