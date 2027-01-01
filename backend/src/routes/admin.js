const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const multer = require('multer');
const { Op } = require('sequelize');
const { Category, Product, Order, ContactMessage, Setting, Customer, Session, Review, Page, ORDER_STATUSES, THEME_COLORS, PAGES } = require('../models');
const { login, requireAdmin, getProfile, updateProfile } = require('../auth');
const { fail, text, int, imageUrl, slugify } = require('../validate');
const { NEXT, withItems, changeStatus } = require('../orderService');
const { hashPassword } = require('../password');

const router = Router();

router.post('/login', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    message: { message: 'Too many attempts. Wait 15 minutes and try again.' },
}), async (req, res) => res.json({ token: await login(req.body?.username, req.body?.password) }));

router.use(requireAdmin);

router.get('/profile', async (req, res) => res.json(await getProfile()));
router.put('/profile', async (req, res) => {
    const username = text(req.body?.username, 'Username', { min: 2, max: 80 });
    const currentPassword = text(req.body?.currentPassword, 'Current password', { max: 128 });
    const password = req.body?.newPassword ? text(req.body.newPassword, 'New password', { min: 8, max: 128 }) : '';
    res.json(await updateProfile({ currentPassword, username, password }));
});

const findOr404 = async (Model, id, options) => (await Model.findByPk(int(id, 'Id', { min: 1 }), options)) || fail('Not found', 404);

async function uniqueSlug(Model, name, currentId) {
    const base = slugify(name).slice(0, 90);
    let slug = base;
    for (let n = 2; await Model.findOne({ where: { slug, id: { [Op.ne]: currentId || 0 } } }); n += 1) slug = `${base}-${n}`;
    return slug;
}

router.get('/stats', async (req, res) => {
    const [products, lowStock, orders, pending, revenue] = await Promise.all([
        Product.count(),
        Product.count({ where: { active: true, stock: { [Op.lte]: 3 } } }),
        Order.count(),
        Order.count({ where: { status: 'pending' } }),
        Order.sum('total', { where: { status: 'delivered' } }),
    ]);
    res.json({ products, lowStock, orders, pending, revenue: revenue || 0 });
});

router.get('/messages', async (req, res) => {
    res.json(await ContactMessage.findAll({
        attributes: ['id', 'name', 'email', 'message', 'createdAt'],
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit: 250,
    }));
});

router.put('/settings', async (req, res) => {
    const themeColor = req.body?.themeColor;
    if (!THEME_COLORS.includes(themeColor)) fail('Choose one of the listed colours');
    await Setting.upsert({ key: 'themeColor', value: themeColor });
    res.json({ themeColor });
});

// Information pages (About us, FAQs, Refund policy)
const pageView = (slug, page) => ({
    slug,
    kind: PAGES[slug].kind,
    title: page?.title || PAGES[slug].title,
    body: page?.body || '',
    items: page?.items || [],
    published: page?.published || false,
});

router.get('/pages', async (req, res) => {
    const saved = await Page.findAll();
    res.json(Object.keys(PAGES).map((slug) => pageView(slug, saved.find((page) => page.slug === slug))));
});

function pageData(body, kind) {
    const published = body?.published === true;
    const data = { title: text(body?.title, 'Title', { max: 100 }), body: '', items: [], published };
    if (kind === 'faq') {
        if (!Array.isArray(body.items) || body.items.length > 30) fail('Add up to 30 questions');
        data.items = body.items.map((item, i) => ({
            question: text(item?.question, `Question ${i + 1}`, { max: 200 }),
            answer: text(item?.answer, `Answer ${i + 1}`, { max: 1000 }),
        }));
    } else if (body.body) {
        data.body = text(body.body, 'Text', { min: 0, max: 10000 });
    }
    if (published) {
        const content = [data.title, data.body, ...data.items.flatMap((i) => [i.question, i.answer])];
        if (!data.body && !data.items.length) fail('Write something before publishing');
        // Starter outlines mark missing facts as [like this].
        if (content.some((value) => /\[[^\]\n]*\]/.test(value))) fail('Replace the text in [square brackets] before publishing');
    }
    return data;
}

router.put('/pages/:slug', async (req, res) => {
    const { slug } = req.params;
    if (!Object.hasOwn(PAGES, slug)) fail('Page not found', 404);
    const [page] = await Page.upsert({ slug, ...pageData(req.body, PAGES[slug].kind) });
    res.json(pageView(slug, page));
});

// Categories
async function categoryData(body, currentId) {
    const name = text(body?.name, 'Name', { max: 80 });
    return {
        name,
        slug: await uniqueSlug(Category, name, currentId),
        description: body.description ? text(body.description, 'Description', { max: 300 }) : '',
        image: imageUrl(body.image),
    };
}
router.post('/categories', async (req, res) => {
    res.status(201).json(await Category.create(await categoryData(req.body)));
});
router.put('/categories/:id', async (req, res) => {
    const category = await findOr404(Category, req.params.id);
    res.json(await category.update(await categoryData(req.body, category.id)));
});
router.delete('/categories/:id', async (req, res) => {
    const category = await findOr404(Category, req.params.id);
    if (await Product.count({ where: { categoryId: category.id } })) {
        fail('Move or delete the products in this category first', 409);
    }
    await category.destroy();
    res.status(204).end();
});

// Products
router.get('/products', async (req, res) => {
    res.json(await Product.findAll({ include: Category, order: [['createdAt', 'DESC'], ['id', 'DESC']], limit: 500 }));
});
const galleryUrls = (value) => {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value) || value.length > 6) fail('Add up to 6 gallery images');
    return value.map(imageUrl).filter(Boolean);
};
async function productData(body, currentId) {
    const name = text(body?.name, 'Name', { max: 120 });
    const suppliedSlug = typeof body?.slug === 'string' ? body.slug.trim() : '';
    const slug = await uniqueSlug(Product, suppliedSlug ? text(suppliedSlug, 'URL slug', { max: 90 }) : name, currentId);
    const price = int(body.price, 'Price', { min: 1 });
    const compare = body.compareAtPrice ? int(body.compareAtPrice, 'Original price', { min: 1 }) : null;
    if (compare && compare <= price) fail('Original price must be higher than the price');
    const category = await findOr404(Category, body.categoryId);
    return {
        name,
        slug,
        metaTitle: body.metaTitle ? text(body.metaTitle, 'SEO title', { max: 70 }) : '',
        metaDescription: body.metaDescription ? text(body.metaDescription, 'SEO description', { max: 160 }) : '',
        description: text(body.description, 'Description', { max: 3000 }),
        price,
        compareAtPrice: compare,
        stock: int(body.stock, 'Stock', { max: 100000 }),
        image: imageUrl(body.image),
        images: galleryUrls(body.images),
        categoryId: category.id,
        featured: Boolean(body.featured),
        active: body.active !== false,
    };
}
router.post('/products', async (req, res) => {
    res.status(201).json(await Product.create(await productData(req.body)));
});
router.put('/products/:id', async (req, res) => {
    const product = await findOr404(Product, req.params.id);
    res.json(await product.update(await productData(req.body, product.id)));
});
router.delete('/products/:id', async (req, res) => {
    await (await findOr404(Product, req.params.id)).destroy();
    res.status(204).end();
});

// Image upload: the type is read from the file's bytes, not from its name.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024, files: 1 } });
const imageType = (b) => {
    if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
    if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
    if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
    return null;
};
router.post('/upload', upload.single('image'), async (req, res) => {
    const ext = req.file && imageType(req.file.buffer);
    if (!ext) fail('Choose a JPG, PNG or WebP image');
    const dir = path.join(__dirname, '..', '..', 'uploads');
    await fs.mkdir(dir, { recursive: true });
    const file = `${crypto.randomUUID()}.${ext}`;
    await fs.writeFile(path.join(dir, file), req.file.buffer);
    res.status(201).json({ url: `/uploads/${file}` });
});

// Orders
const orderView = (order) => ({ ...order.toJSON(), nextStatuses: NEXT[order.status] });

router.get('/orders', async (req, res) => {
    const where = ORDER_STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    if (q) {
        const like = { [Op.like]: `%${q.replace(/[\\%_]/g, '\\$&')}%` };
        where[Op.or] = [{ orderNumber: like }, { customerName: like }, { email: like }, { phone: like }];
    }
    const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 10000);
    const limit = 20;
    const { rows, count } = await Order.findAndCountAll({
        where,
        include: withItems,
        distinct: true,
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit,
        offset: (page - 1) * limit,
    });
    res.json({ items: rows.map(orderView), page, pages: Math.max(Math.ceil(count / limit), 1) });
});

router.patch('/orders/:id', async (req, res) => {
    const id = int(req.params.id, 'Id', { min: 1 });
    await changeStatus({ id }, req.body?.status);
    res.json(orderView(await Order.findByPk(id, { include: withItems })));
});

// Customers. With no email service, a forgotten password is reset here.
router.get('/customers', async (req, res) => {
    const customers = await Customer.findAll({
        attributes: ['id', 'name', 'email', 'phone', 'city', 'createdAt'],
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit: 250,
    });
    res.json(customers);
});

router.post('/customers/:id/password', async (req, res) => {
    const customer = await findOr404(Customer, req.params.id);
    const password = crypto.randomBytes(9).toString('base64url');
    await customer.update({ passwordHash: await hashPassword(password) });
    await Session.destroy({ where: { customerId: customer.id } });
    res.json({ password }); // shown once to the admin; only the hash is stored
});

// Reviews
router.get('/reviews', async (req, res) => {
    res.json(await Review.findAll({
        include: [{ model: Product, attributes: ['name', 'slug'] }, { model: Customer, attributes: ['name', 'email'] }],
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit: 250,
    }));
});
router.delete('/reviews/:id', async (req, res) => {
    await (await findOr404(Review, req.params.id)).destroy();
    res.status(204).end();
});

module.exports = router;
