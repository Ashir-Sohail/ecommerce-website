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
    // Extra gallery photos; `image` stays the main one.
    images: {
        type: DataTypes.JSON,
        get() {
            const value = this.getDataValue('images');
            return Array.isArray(value) ? value : [];
        },
    },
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
OrderItem.belongsTo(Order, { foreignKey: { name: 'orderId', allowNull: false }, onDelete: 'CASCADE' });
OrderItem.belongsTo(Product, { foreignKey: 'productId', onDelete: 'SET NULL' });

const Customer = sequelize.define('customer', {
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(150), allowNull: false, unique: 'customer_email' },
    passwordHash: { type: DataTypes.STRING(200), allowNull: false },
    phone: { type: DataTypes.STRING(30), allowNull: false, defaultValue: '' },
    address: { type: DataTypes.STRING(300), allowNull: false, defaultValue: '' },
    city: { type: DataTypes.STRING(80), allowNull: false, defaultValue: '' },
});

const Session = sequelize.define('session', {
    tokenHash: { type: DataTypes.CHAR(64), primaryKey: true },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
});

const Review = sequelize.define('review', {
    rating: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
    title: { type: DataTypes.STRING(100), allowNull: false, defaultValue: '' },
    body: { type: DataTypes.STRING(1000), allowNull: false },
}, { indexes: [{ unique: true, name: 'review_once', fields: ['product_id', 'customer_id'] }] });

const WishlistItem = sequelize.define('wishlistItem', {}, {
    indexes: [{ unique: true, name: 'wishlist_once', fields: ['customer_id', 'product_id'] }],
});

const ownedBy = (name) => ({ foreignKey: { name, allowNull: false }, onDelete: 'CASCADE' });
Customer.hasMany(Session, ownedBy('customerId'));
Session.belongsTo(Customer, ownedBy('customerId'));
Customer.hasMany(Review, ownedBy('customerId'));
Review.belongsTo(Customer, ownedBy('customerId'));
Product.hasMany(Review, ownedBy('productId'));
Review.belongsTo(Product, ownedBy('productId'));
Customer.hasMany(WishlistItem, ownedBy('customerId'));
WishlistItem.belongsTo(Customer, ownedBy('customerId'));
Product.hasMany(WishlistItem, ownedBy('productId'));
WishlistItem.belongsTo(Product, ownedBy('productId'));
// Guest orders have no customer.
Customer.hasMany(Order, { foreignKey: 'customerId', onDelete: 'SET NULL' });
Order.belongsTo(Customer, { foreignKey: 'customerId', onDelete: 'SET NULL' });

// Store-wide options the admin can change.
const Setting = sequelize.define('setting', {
    key: { type: DataTypes.STRING(40), primaryKey: true },
    value: { type: DataTypes.STRING(100), allowNull: false },
});

const THEME_COLORS = ['pine', 'ocean', 'plum', 'clay', 'graphite'];

// Information pages the admin writes. The key is the storefront address, for example /about.
// To add a page, add a line here. 'faq' pages hold questions and answers; 'text' pages hold a body.
const PAGES = {
    about: { title: 'About us', kind: 'text' },
    faqs: { title: 'FAQs', kind: 'faq' },
    'refund-policy': { title: 'Refund policy', kind: 'text' },
};

const Page = sequelize.define('page', {
    slug: { type: DataTypes.STRING(40), primaryKey: true },
    title: { type: DataTypes.STRING(100), allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: false },
    items: {
        type: DataTypes.JSON,
        get() {
            const value = this.getDataValue('items');
            return Array.isArray(value) ? value : [];
        },
    },
    published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
});

module.exports = {
    sequelize, Category, Product, Order, OrderItem, ContactMessage, Setting,
    Customer, Session, Review, WishlistItem, Page, ORDER_STATUSES, THEME_COLORS, PAGES,
};
