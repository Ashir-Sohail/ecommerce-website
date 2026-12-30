const { DataTypes } = require('sequelize');
const { sequelize } = require('./models');

// sequelize.sync() creates tables but does not add columns to existing tables.
async function migrate() {
    const query = sequelize.getQueryInterface();
    const columns = await query.describeTable('products');
    if (!columns.meta_title) {
        await query.addColumn('products', 'meta_title', {
            type: DataTypes.STRING(70),
            allowNull: false,
            defaultValue: '',
        });
    }
    if (!columns.meta_description) {
        await query.addColumn('products', 'meta_description', {
            type: DataTypes.STRING(160),
            allowNull: false,
            defaultValue: '',
        });
    }
}

module.exports = migrate;
