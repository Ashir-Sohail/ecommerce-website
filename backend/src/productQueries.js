// Ratings are calculated from reviews, so they can never drift out of date.
const { fn, col } = require('sequelize');
const { Category, Review } = require('./models');

const withCategory = { model: Category, attributes: ['id', 'name', 'slug'] };

async function addRatings(products) {
    const rows = products.length ? await Review.findAll({
        attributes: ['productId', [fn('AVG', col('rating')), 'average'], [fn('COUNT', col('id')), 'count']],
        where: { productId: products.map((p) => p.id) },
        group: ['productId'],
        raw: true,
    }) : [];
    const byId = new Map(rows.map((r) => [r.productId, { average: Math.round(r.average * 10) / 10, count: Number(r.count) }]));
    return products.map((p) => ({ ...p.toJSON(), rating: byId.get(p.id) || { average: 0, count: 0 } }));
}

module.exports = { withCategory, addRatings };
