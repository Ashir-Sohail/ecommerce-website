require('dotenv').config({ quiet: true });

const adminPassword = process.env.ADMIN_PASSWORD || '';

module.exports = {
    port: Number(process.env.PORT) || 5000,
    db: {
        host: process.env.DB_HOST || 'mysql',
        port: Number(process.env.DB_PORT) || 3306,
        name: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
    },
    // Admin stays disabled unless a password of 8+ characters is set.
    adminUsername: process.env.ADMIN_USERNAME || 'admin',
    adminPassword: adminPassword.length >= 8 ? adminPassword : '',
    corsOrigin: process.env.CORS_ORIGIN || '',
    trustProxy: Number(process.env.TRUST_PROXY) || 0,
    seedDemo: process.env.SEED_DEMO === 'true',
    // Prices are whole rupees (integers), so totals never have rounding errors.
    shippingFee: Number(process.env.SHIPPING_FEE ?? 250),
    freeShippingFrom: Number(process.env.FREE_SHIPPING_FROM ?? 10000),
};
