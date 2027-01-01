const { DataTypes } = require('sequelize');
const { sequelize } = require('./models');

const text = (length) => ({ type: DataTypes.STRING(length), allowNull: false, defaultValue: '' });

// Columns added after the first release, by table.
const COLUMNS = {
    products: {
        meta_title: text(70),
        meta_description: text(160),
        images: { type: DataTypes.JSON },
    },
    orders: {
        customer_id: {
            type: DataTypes.INTEGER,
            references: { model: 'customers', key: 'id' },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE',
        },
    },
};

// sequelize.sync() creates tables but does not add columns to existing tables.
async function migrate() {
    const query = sequelize.getQueryInterface();
    for (const [table, columns] of Object.entries(COLUMNS)) {
        const existing = await query.describeTable(table);
        for (const [name, definition] of Object.entries(columns)) {
            if (!existing[name]) await query.addColumn(table, name, definition);
        }
    }
}

module.exports = migrate;
