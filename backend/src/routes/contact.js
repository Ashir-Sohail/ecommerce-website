const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const { ContactMessage } = require('../models');
const { text, email } = require('../validate');

const router = Router();

router.post('/', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many messages. Please try again later.' },
}), async (req, res) => {
    const body = req.body || {};
    // Quietly accept the request if the hidden honeypot was completed.
    if (typeof body.website === 'string' && body.website.trim()) return res.status(201).json({ success: true });
    const message = {
        name: text(body.name, 'Name', { min: 2, max: 100 }),
        email: email(body.email),
        message: text(body.message, 'Message', { min: 10, max: 2000 }),
    };
    await ContactMessage.create(message);
    res.status(201).json({ success: true });
});

module.exports = router;
