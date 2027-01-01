// Order rules shared by the shop, customer accounts and the admin.
const { sequelize, Product, Order, OrderItem } = require('./models');
const { fail } = require('./validate');

const NEXT = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['shipped', 'cancelled'],
    shipped: ['delivered'],
    delivered: [],
    cancelled: [],
};

const withItems = { model: OrderItem, as: 'items' };

// Never add email, phone or address here: this is what tracking returns.
const publicOrder = (order) => ({
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    createdAt: order.createdAt,
    city: order.city,
    items: order.items.map(({ name, price, quantity }) => ({ name, price, quantity })),
});

// Row lock, so stock is returned once even if two cancellations arrive together.
// `allowed` can narrow which starting statuses the caller may change.
async function changeStatus(where, status, { allowed } = {}) {
    return sequelize.transaction(async (transaction) => {
        const order = await Order.findOne({ where, lock: transaction.LOCK.UPDATE, transaction });
        if (!order) fail('Order not found', 404);
        if (!NEXT[order.status].includes(status) || (allowed && !allowed.includes(order.status))) {
            fail(`A ${order.status} order cannot become ${status}`, 409);
        }
        if (status === 'cancelled') {
            const items = await OrderItem.findAll({ where: { orderId: order.id }, order: [['productId', 'ASC']], transaction });
            for (const item of items.filter((i) => i.productId)) {
                await Product.increment('stock', { by: item.quantity, where: { id: item.productId }, transaction });
            }
        }
        await order.update({ status }, { transaction });
        return order.id;
    });
}

module.exports = { NEXT, withItems, publicOrder, changeStatus };
