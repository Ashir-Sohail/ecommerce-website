const path = require('path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cors = require('cors');
const config = require('./config');
const { HttpError } = require('./validate');

const app = express();

app.set('trust proxy', config.trustProxy);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());
// Same-origin by default: the frontend reaches the API through its proxy.
if (config.corsOrigin) app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '50kb' }));

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), { maxAge: '30d', immutable: true }));

app.get('/api', (req, res) => res.json({ success: true, message: 'Store API is running' }));
app.use('/api', require('./routes/catalog'));
app.use('/api/products/:slug/reviews', require('./routes/reviews'));
app.use('/api/account', require('./routes/account'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/admin', require('./routes/admin'));

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
    if (err.name === 'SequelizeUniqueConstraintError') {
        return res.status(409).json({ message: 'That name is already in use' });
    }
    if (err.name === 'MulterError') return res.status(400).json({ message: 'Image must be 3 MB or smaller' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON' });
    if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request too large' });
    console.error(err);
    res.status(500).json({ message: 'Something went wrong on our side. Please try again.' });
});

module.exports = app;
