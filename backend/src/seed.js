const { sequelize, Category, Product } = require('./models');
const { slugify } = require('./validate');

const categories = [
    ['Ceramics', 'Hand-thrown stoneware for the table and shelf.', 'vase'],
    ['Lighting', 'Warm, low light for evenings.', 'lamp'],
    ['Textiles', 'Washed linen and soft wool.', 'throw'],
    ['Wood and table', 'Oiled hardwood made to be used.', 'board'],
];

// name, category index, price, original price, stock, featured, art, description
const products = [
    ['Celadon bud vase', 0, 3200, null, 18, true, 'vase', 'A narrow-necked stoneware vase in a pale green glaze. Holds a single stem or a small dried bunch. 18 cm tall.'],
    ['Speckled serving bowl', 0, 4800, 5600, 9, true, 'bowl', 'A wide, shallow bowl with a speckled oat glaze. Food safe and dishwasher safe. 28 cm across.'],
    ['Morning mugs, set of two', 0, 2900, null, 24, false, 'mugs', 'Two thick-walled mugs that keep tea warm. 320 ml each.'],
    ['Fluted water jug', 0, 5200, null, 3, false, 'jug', 'A 1.2 litre jug with a fluted body and a drip-free spout.'],
    ['Brass dome table lamp', 1, 14500, 17000, 6, true, 'lamp', 'A brushed brass shade on a slim stem, casting a soft downward glow. 42 cm tall. Bulb included.'],
    ['Paper globe pendant', 1, 6800, null, 12, false, 'pendant', 'A ribbed paper shade that diffuses light evenly. 40 cm diameter. Cord sold with the shade.'],
    ['Stoneware candle holders', 1, 2400, null, 30, false, 'candle', 'A pair of holders in two heights for standard taper candles.'],
    ['Washed linen throw', 2, 8900, null, 10, true, 'throw', 'A pre-washed pure linen throw that softens with use. 130 by 180 cm.'],
    ['Wool cushion cover', 2, 3600, 4200, 15, false, 'cushion', 'A textured wool cover with a hidden zip. 45 by 45 cm. Insert not included.'],
    ['Walnut serving board', 3, 5400, null, 14, true, 'board', 'A solid walnut board with a hanging hole, finished with food-safe oil. 45 cm long.'],
    ['Round oak tray', 3, 4600, null, 0, false, 'tray', 'A turned oak tray with a raised rim. 36 cm across.'],
    ['Olive wood spoons', 3, 1800, null, 40, false, 'spoons', 'Three cooking spoons carved from olive wood. Hand wash only.'],
];

module.exports = async function seed() {
    if (await Category.count()) return;
    await sequelize.transaction(async (transaction) => {
        const saved = [];
        for (const [name, description, art] of categories) {
            saved.push(await Category.create(
                { name, description, slug: slugify(name), image: `/products/${art}.svg` }, { transaction }));
        }
        for (const [name, c, price, compareAtPrice, stock, featured, art, description] of products) {
            await Product.create({
                name, slug: slugify(name), categoryId: saved[c].id, price, compareAtPrice,
                stock, featured, description, image: `/products/${art}.svg`,
            }, { transaction });
        }
    });
    console.log('Demo catalogue added');
};

if (require.main === module) {
    sequelize.sync().then(module.exports).then(() => sequelize.close());
}
