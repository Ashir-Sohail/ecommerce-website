const app = require('./src/app');
const config = require('./src/config');
const { sequelize } = require('./src/models');
const seed = require('./src/seed');

async function start() {
    await sequelize.authenticate();
    await sequelize.sync(); // creates missing tables only; use migrations before changing columns
    if (config.seedDemo) await seed();
    app.listen(config.port, '0.0.0.0', () => console.log(`Server running on port ${config.port}`));
}

start().catch((err) => {
    console.error('Startup failed:', err);
    process.exit(1);
});
