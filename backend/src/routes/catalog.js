const { Router } = require('express');
const { Op } = require('sequelize');
const { Category, Product, Setting } = require('../models');
const { fail } = require('../validate');
const config = require('../config');

const router = Router();

const SORTS = {
    newest: [['createdAt', 'DESC'], ['id', 'DESC']],
    price_asc: [['price', 'ASC'], ['id', 'ASC']],
    price_desc: [['price', 'DESC'], ['id', 'ASC']],
    name: [['name', 'ASC']],
};
const withCategory = { model: Category, attributes: ['id', 'name', 'slug'] };

router.get('/settings', async (req, res) => {
    const theme = await Setting.findByPk('themeColor');
    res.json({
        shippingFee: config.shippingFee,
        freeShippingFrom: config.freeShippingFrom,
        themeColor: theme?.value || 'pine',
    });
});

router.get('/categories', async (req, res) => {
    res.json(await Category.findAll({ order: [['name', 'ASC']] }));
});

router.get('/products', async (req, res) => {
    const str = (v) => (typeof v === 'string' ? v : '');
    const page = Math.min(Math.max(parseInt(str(req.query.page), 10) || 1, 1), 10000);
    const limit = Math.min(Math.max(parseInt(str(req.query.limit), 10) || 12, 1), 48);
    const where = { active: true };
    const include = { ...withCategory };

    const q = str(req.query.q).trim().slice(0, 80);
    if (q) where.name = { [Op.like]: `%${q.replace(/[\\%_]/g, '\\$&')}%` };
    if (str(req.query.category)) include.where = { slug: str(req.query.category) };
    if (req.query.featured === 'true') where.featured = true;
    if (str(req.query.ids)) where.id = str(req.query.ids).split(',').slice(0, 48).map(Number).filter(Number.isInteger);

    const { rows, count } = await Product.findAndCountAll({
        where,
        include,
        order: Object.hasOwn(SORTS, str(req.query.sort)) ? SORTS[str(req.query.sort)] : SORTS.newest,
        limit,
        offset: (page - 1) * limit,
    });
    res.json({ items: rows, total: count, page, pages: Math.max(Math.ceil(count / limit), 1) });
});

router.get('/products/:slug', async (req, res) => {
    const product = await Product.findOne({ where: { slug: req.params.slug, active: true }, include: withCategory });
    if (!product) fail('Product not found', 404);
    res.json(product);
});

module.exports = router;
