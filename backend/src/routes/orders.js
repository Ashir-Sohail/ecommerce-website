const crypto = require('crypto');
const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const { sequelize, Product, Order, OrderItem } = require('../models');
const { fail, text, int, email } = require('../validate');
const config = require('../config');
const { publicOrder } = require('../orderService');
const { loadCustomer } = require('../customerAuth');

const router = Router();

const limiter = (limit) => rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Wait a few minutes and try again.' },
});

router.post('/', limiter(20), loadCustomer, async (req, res) => {
    const body = req.body || {};
    const customer = {
        customerName: text(body.customerName, 'Name', { min: 2, max: 100 }),
        email: email(body.email),
        phone: text(body.phone, 'Phone', { min: 7, max: 30 }),
        address: text(body.address, 'Address', { min: 8, max: 300 }),
        city: text(body.city, 'City', { min: 2, max: 80 }),
        notes: body.notes ? text(body.notes, 'Notes', { max: 500 }) : '',
    };

    if (!Array.isArray(body.items) || !body.items.length || body.items.length > 30) fail('Your cart is empty or too large');
    const quantities = new Map();
    for (const item of body.items) {
        const id = int(item?.productId, 'Product', { min: 1 });
        const qty = int(item?.quantity, 'Quantity', { min: 1, max: 20 });
        quantities.set(id, (quantities.get(id) || 0) + qty);
    }

    const order = await sequelize.transaction(async (transaction) => {
        // Rows are locked in id order so two buyers cannot take the same last item.
        const products = await Product.findAll({
            where: { id: [...quantities.keys()], active: true },
            order: [['id', 'ASC']],
            lock: transaction.LOCK.UPDATE,
            transaction,
        });
        if (products.length !== quantities.size) fail('An item in your cart is no longer available', 409);

        let subtotal = 0;
        const items = [];
        for (const product of products) {
            const quantity = quantities.get(product.id);
            if (product.stock < quantity) {
                fail(product.stock ? `Only ${product.stock} left of ${product.name}` : `${product.name} is sold out`, 409);
            }
            await product.decrement('stock', { by: quantity, transaction });
            subtotal += product.price * quantity; // price always comes from the database
            items.push({ productId: product.id, name: product.name, price: product.price, quantity });
        }

        const shipping = subtotal >= config.freeShippingFrom ? 0 : config.shippingFee;
        // Remember delivery details for next time, only if the signed-in customer asked.
        if (req.customer && body.saveDetails) {
            const { phone, address, city } = customer;
            await req.customer.update({ phone, address, city }, { transaction });
        }
        return Order.create({
            ...customer,
            customerId: req.customer?.id || null,
            orderNumber: `CL-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
            subtotal,
            shipping,
            total: subtotal + shipping,
            items,
        }, { include: [{ model: OrderItem, as: 'items' }], transaction });
    });

    res.status(201).json(publicOrder(order));
});

// Tracking needs both values, so an order number alone reveals nothing.
router.post('/track', limiter(30), async (req, res) => {
    const order = await Order.findOne({
        where: {
            orderNumber: text(req.body?.orderNumber, 'Order number', { max: 20 }).toUpperCase(),
            email: email(req.body?.email),
        },
        include: [{ model: OrderItem, as: 'items' }],
    });
    if (!order) fail('No order matches that number and email', 404);
    res.json(publicOrder(order));
});

module.exports = router;
