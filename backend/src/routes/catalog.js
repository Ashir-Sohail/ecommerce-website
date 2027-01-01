const { Router } = require('express');
const { Op, col, literal, where: sqlWhere } = require('sequelize');
const { sequelize, Category, Product, Setting, Page, PAGES } = require('../models');
const { fail } = require('../validate');
const { withCategory, addRatings } = require('../productQueries');
const config = require('../config');

const router = Router();

// Fixed SQL only: nothing from the request is ever placed in these strings.
const AVERAGE_RATING = '(SELECT COALESCE(AVG(r.rating), 0) FROM reviews r WHERE r.product_id = `product`.`id`)';
const UNITS_SOLD = `(SELECT COALESCE(SUM(i.quantity), 0) FROM order_items i JOIN orders o ON o.id = i.order_id
    WHERE i.product_id = \`product\`.\`id\` AND o.status <> 'cancelled')`;

const SORTS = {
    newest: [['createdAt', 'DESC'], ['id', 'DESC']],
    price_asc: [['price', 'ASC'], ['id', 'ASC']],
    price_desc: [['price', 'DESC'], ['id', 'ASC']],
    name: [['name', 'ASC']],
    popular: [[literal(UNITS_SOLD), 'DESC'], ['id', 'DESC']],
    rating: [[literal(AVERAGE_RATING), 'DESC'], ['id', 'DESC']],
};

const str = (v) => (typeof v === 'string' ? v : '');
const number = (v) => (/^\d{1,9}$/.test(str(v)) ? Number(v) : null);

router.get('/settings', async (req, res) => {
    const theme = await Setting.findByPk('themeColor');
    res.json({
        shippingFee: config.shippingFee,
        freeShippingFrom: config.freeShippingFrom,
        themeColor: theme?.value || 'pine',
    });
});

// Only published pages are visible to shoppers.
router.get('/pages', async (req, res) => {
    const pages = await Page.findAll({ where: { published: true }, attributes: ['slug', 'title'] });
    res.json(Object.keys(PAGES).map((slug) => pages.find((page) => page.slug === slug)).filter(Boolean));
});

router.get('/pages/:slug', async (req, res) => {
    const { slug } = req.params;
    const page = Object.hasOwn(PAGES, slug) && await Page.findOne({ where: { slug, published: true } });
    if (!page) fail('Page not found', 404);
    res.json({ slug, kind: PAGES[slug].kind, title: page.title, body: page.body, items: page.items, updatedAt: page.updatedAt });
});

router.get('/categories', async (req, res) => {
    res.json(await Category.findAll({ order: [['name', 'ASC']] }));
});

// What the shop filters can offer: how many products each category has, and the price range.
router.get('/facets', async (req, res) => {
    const [counts, range] = await Promise.all([
        Product.count({ where: { active: true }, group: ['category_id'] }),
        Product.findOne({
            attributes: [[sequelize.fn('MIN', col('price')), 'min'], [sequelize.fn('MAX', col('price')), 'max']],
            where: { active: true },
            raw: true,
        }),
    ]);
    res.json({
        counts: Object.fromEntries(counts.map((row) => [row.category_id, Number(row.count)])),
        total: counts.reduce((n, row) => n + Number(row.count), 0),
        minPrice: range?.min || 0,
        maxPrice: range?.max || 0,
    });
});

router.get('/products', async (req, res) => {
    const page = Math.min(Math.max(parseInt(str(req.query.page), 10) || 1, 1), 10000);
    const limit = Math.min(Math.max(parseInt(str(req.query.limit), 10) || 12, 1), 48);
    const where = { active: true };
    const conditions = [];
    const include = { ...withCategory };

    const q = str(req.query.q).trim().slice(0, 80);
    if (q) {
        const like = { [Op.like]: `%${q.replace(/[\\%_]/g, '\\$&')}%` };
        conditions.push({ [Op.or]: [{ name: like }, { description: like }, { '$category.name$': like }] });
    }
    if (str(req.query.category)) include.where = { slug: str(req.query.category) };
    if (req.query.featured === 'true') where.featured = true;
    if (str(req.query.ids)) where.id = str(req.query.ids).split(',').slice(0, 48).map(Number).filter(Number.isInteger);

    const min = number(req.query.min);
    const max = number(req.query.max);
    if (min !== null) conditions.push({ price: { [Op.gte]: min } });
    if (max !== null) conditions.push({ price: { [Op.lte]: max } });
    if (req.query.stock === 'true') where.stock = { [Op.gt]: 0 };
    if (req.query.sale === 'true') conditions.push({ compareAtPrice: { [Op.gt]: col('product.price') } });
    const rating = number(req.query.rating);
    if (rating >= 1 && rating <= 5) conditions.push(sqlWhere(literal(AVERAGE_RATING), { [Op.gte]: rating }));
    if (conditions.length) where[Op.and] = conditions;

    const sort = str(req.query.sort);
    const { rows, count } = await Product.findAndCountAll({
        where,
        include,
        order: Object.hasOwn(SORTS, sort) ? SORTS[sort] : SORTS.newest,
        limit,
        offset: (page - 1) * limit,
    });
    res.json({ items: await addRatings(rows), total: count, page, pages: Math.max(Math.ceil(count / limit), 1) });
});

router.get('/products/:slug', async (req, res) => {
    const product = await Product.findOne({ where: { slug: req.params.slug, active: true }, include: withCategory });
    if (!product) fail('Product not found', 404);
    res.json((await addRatings([product]))[0]);
});

module.exports = router;
