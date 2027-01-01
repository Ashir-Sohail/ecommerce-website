// Mounted at /api/products/:slug/reviews. Only customers with a delivered order may review.
const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const { Product, Order, OrderItem, Review, Customer } = require('../models');
const { loadCustomer, requireCustomer } = require('../customerAuth');
const { fail, text, int } = require('../validate');

const router = Router({ mergeParams: true });

async function findProduct(slug) {
    return (await Product.findOne({ where: { slug, active: true }, attributes: ['id'] })) || fail('Product not found', 404);
}

async function hasBought(customerId, productId) {
    return Boolean(await OrderItem.findOne({
        where: { productId },
        include: { model: Order, required: true, where: { customerId, status: 'delivered' }, attributes: [] },
        attributes: ['id'],
    }));
}

// "Sara Ahmed Khan" is shown as "Sara K." so full names are not published.
const displayName = (name) => {
    const [first, ...rest] = name.trim().split(/\s+/);
    return rest.length ? `${first} ${rest.at(-1)[0].toUpperCase()}.` : first;
};

// The answer depends on who is signed in, so it must not be cached.
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, loadCustomer);

router.get('/', async (req, res) => {
    const product = await findProduct(req.params.slug);
    const reviews = await Review.findAll({
        where: { productId: product.id },
        include: { model: Customer, attributes: ['name'] },
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit: 200,
    });
    const view = (r) => ({
        id: r.id, rating: r.rating, title: r.title, body: r.body, createdAt: r.createdAt,
        author: displayName(r.customer.name),
    });
    const mine = req.customer && reviews.find((r) => r.customerId === req.customer.id);
    const breakdown = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: reviews.filter((r) => r.rating === stars).length }));
    res.json({
        items: reviews.map(view),
        count: reviews.length,
        average: reviews.length ? Math.round((reviews.reduce((n, r) => n + r.rating, 0) / reviews.length) * 10) / 10 : 0,
        breakdown,
        mine: mine ? view(mine) : null,
        canReview: Boolean(req.customer) && (Boolean(mine) || await hasBought(req.customer.id, product.id)),
    });
});

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Wait a few minutes and try again.' },
});

// One review per customer per product; sending again replaces it.
router.put('/mine', limiter, requireCustomer, async (req, res) => {
    const product = await findProduct(req.params.slug);
    const data = {
        rating: int(req.body?.rating, 'Rating', { min: 1, max: 5 }),
        title: req.body?.title ? text(req.body.title, 'Title', { max: 100 }) : '',
        body: text(req.body?.body, 'Review', { min: 10, max: 1000 }),
    };
    const where = { productId: product.id, customerId: req.customer.id };
    const existing = await Review.findOne({ where });
    if (existing) await existing.update(data);
    else {
        if (!await hasBought(req.customer.id, product.id)) fail('You can review this after it has been delivered to you', 403);
        await Review.create({ ...where, ...data });
    }
    res.status(existing ? 200 : 201).json({ success: true });
});

router.delete('/mine', requireCustomer, async (req, res) => {
    const product = await findProduct(req.params.slug);
    await Review.destroy({ where: { productId: product.id, customerId: req.customer.id } });
    res.status(204).end();
});

module.exports = router;
