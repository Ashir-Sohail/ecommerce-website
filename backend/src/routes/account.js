const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const { sequelize, Customer, Order, Product, WishlistItem } = require('../models');
const { startSession, endSession, endOtherSessions, loadCustomer, requireCustomer } = require('../customerAuth');
const { hashPassword, verifyPassword } = require('../password');
const { withItems, publicOrder, changeStatus } = require('../orderService');
const { withCategory, addRatings } = require('../productQueries');
const { fail, text, int, email } = require('../validate');

const router = Router();

const limiter = (options) => rateLimit({
    windowMs: 15 * 60 * 1000,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Wait 15 minutes and try again.' },
    ...options,
});

const profile = (c) => ({ name: c.name, email: c.email, phone: c.phone, address: c.address, city: c.city });
const newPassword = (value) => text(value, 'Password', { min: 8, max: 128 });
// Used when the email is unknown, so both failures take the same time.
const decoyHash = hashPassword('not-a-real-password');

// Personal data: browsers and proxies must not keep copies.
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, loadCustomer);

router.get('/me', (req, res) => res.json({ customer: req.customer ? profile(req.customer) : null }));

router.post('/register', limiter({ limit: 10 }), async (req, res) => {
    const data = {
        name: text(req.body?.name, 'Name', { min: 2, max: 100 }),
        email: email(req.body?.email),
    };
    const password = newPassword(req.body?.password);
    if (await Customer.findOne({ where: { email: data.email } })) fail('An account with this email already exists. Sign in instead.', 409);
    const customer = await Customer.create({ ...data, passwordHash: await hashPassword(password) });
    await startSession(req, res, customer.id);
    res.status(201).json({ customer: profile(customer) });
});

router.post('/login', limiter({ limit: 10, skipSuccessfulRequests: true }), async (req, res) => {
    const address = email(req.body?.email);
    const customer = await Customer.findOne({ where: { email: address } });
    const matches = await verifyPassword(req.body?.password, customer?.passwordHash || await decoyHash);
    if (!customer || !matches) fail('Wrong email or password', 401);
    await startSession(req, res, customer.id);
    res.json({ customer: profile(customer) });
});

router.post('/logout', async (req, res) => {
    await endSession(req, res);
    res.status(204).end();
});

router.use(requireCustomer);

router.put('/profile', async (req, res) => {
    const body = req.body || {};
    const optional = (value, label, options) => (value ? text(value, label, options) : '');
    await req.customer.update({
        name: text(body.name, 'Name', { min: 2, max: 100 }),
        phone: optional(body.phone, 'Phone', { min: 7, max: 30 }),
        address: optional(body.address, 'Address', { min: 8, max: 300 }),
        city: optional(body.city, 'City', { min: 2, max: 80 }),
    });
    res.json({ customer: profile(req.customer) });
});

router.put('/password', limiter({ limit: 10, skipSuccessfulRequests: true }), async (req, res) => {
    const next = newPassword(req.body?.newPassword);
    // 400, not 401: the session is fine, only the typed password is wrong.
    if (!await verifyPassword(req.body?.currentPassword, req.customer.passwordHash)) fail('Current password is incorrect');
    await req.customer.update({ passwordHash: await hashPassword(next) });
    await endOtherSessions(req, req.customer.id);
    res.status(204).end();
});

// Orders: the account view adds what is needed to link back to products.
async function accountOrders(orders) {
    const ids = orders.flatMap((o) => o.items.map((i) => i.productId)).filter(Boolean);
    const products = await Product.findAll({ where: { id: ids, active: true }, attributes: ['id', 'slug', 'image'] });
    const byId = new Map(products.map((p) => [p.id, p]));
    return orders.map((order) => ({
        ...publicOrder(order),
        canCancel: order.status === 'pending',
        items: order.items.map(({ name, price, quantity, productId }) => ({
            name, price, quantity,
            productId: byId.has(productId) ? productId : null,
            slug: byId.get(productId)?.slug || null,
            image: byId.get(productId)?.image || '',
        })),
    }));
}

router.get('/orders', async (req, res) => {
    const orders = await Order.findAll({
        where: { customerId: req.customer.id },
        include: withItems,
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit: 100,
    });
    res.json(await accountOrders(orders));
});

// A customer can cancel only before the store has confirmed the order.
router.post('/orders/:orderNumber/cancel', async (req, res) => {
    const where = { orderNumber: req.params.orderNumber, customerId: req.customer.id };
    const id = await changeStatus(where, 'cancelled', { allowed: ['pending'] });
    res.json((await accountOrders([await Order.findByPk(id, { include: withItems })]))[0]);
});

// Wishlist
async function wishlist(customerId) {
    const rows = await WishlistItem.findAll({
        where: { customerId },
        include: { model: Product, required: true, where: { active: true }, include: withCategory },
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit: 100,
    });
    return addRatings(rows.map((r) => r.product));
}

async function saveWishlist(customerId, ids) {
    await sequelize.transaction(async (transaction) => {
        const products = await Product.findAll({ where: { id: ids, active: true }, attributes: ['id'], transaction });
        await WishlistItem.bulkCreate(products.map((p) => ({ customerId, productId: p.id })), { ignoreDuplicates: true, transaction });
    });
}

router.get('/wishlist', async (req, res) => res.json(await wishlist(req.customer.id)));

// Adds what a visitor saved before signing in.
router.post('/wishlist', async (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.slice(0, 100).map((id) => int(id, 'Product', { min: 1 })) : [];
    await saveWishlist(req.customer.id, ids);
    res.json(await wishlist(req.customer.id));
});

router.delete('/wishlist/:productId', async (req, res) => {
    await WishlistItem.destroy({ where: { customerId: req.customer.id, productId: int(req.params.productId, 'Product', { min: 1 }) } });
    res.status(204).end();
});

module.exports = router;
