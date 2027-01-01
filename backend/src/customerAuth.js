// Customer sessions: a random token in an HttpOnly cookie, its hash in the database.
// Sessions survive restarts and can be revoked.
const crypto = require('crypto');
const { Op } = require('sequelize');
const { Customer, Session } = require('./models');
const { fail } = require('./validate');

const COOKIE = 'session';
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

function readToken(req) {
    const match = (req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]+)`));
    return match ? match[1] : '';
}

// SameSite=Lax stops other sites from sending the cookie with their form posts.
const cookieOptions = (req) => ({ httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/api' });

async function startSession(req, res, customerId) {
    const token = crypto.randomBytes(32).toString('base64url');
    await Session.destroy({ where: { expiresAt: { [Op.lt]: new Date() } } });
    await Session.create({ tokenHash: hashToken(token), customerId, expiresAt: new Date(Date.now() + TTL_MS) });
    res.cookie(COOKIE, token, { ...cookieOptions(req), maxAge: TTL_MS });
}

async function endSession(req, res) {
    const token = readToken(req);
    if (token) await Session.destroy({ where: { tokenHash: hashToken(token) } });
    res.clearCookie(COOKIE, cookieOptions(req));
}

// Signs the customer out on every device except the one making this request.
async function endOtherSessions(req, customerId) {
    await Session.destroy({ where: { customerId, tokenHash: { [Op.ne]: hashToken(readToken(req)) } } });
}

// Sets req.customer when a valid session exists; never rejects.
async function loadCustomer(req, res, next) {
    const token = readToken(req);
    if (token) {
        const session = await Session.findOne({
            where: { tokenHash: hashToken(token), expiresAt: { [Op.gt]: new Date() } },
            include: Customer,
        });
        req.customer = session?.customer || null;
    }
    next();
}

function requireCustomer(req, res, next) {
    if (!req.customer) fail('Please sign in to continue', 401);
    next();
}

module.exports = { startSession, endSession, endOtherSessions, loadCustomer, requireCustomer };
