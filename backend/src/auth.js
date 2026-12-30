const crypto = require('crypto');
const { adminUsername, adminPassword } = require('./config');
const { fail } = require('./validate');

const secret = crypto.randomBytes(32); // a restart signs admins out
const TTL_MS = 8 * 60 * 60 * 1000;

const sign = (data) => crypto.createHmac('sha256', secret).update(data).digest('base64url');
const digest = (value) => crypto.createHash('sha256').update(value).digest();

function login(username, password) {
    if (!adminPassword) fail('Admin is disabled. Set ADMIN_PASSWORD (8+ characters) in .env and restart.', 503);
    const matches = (given, expected) => crypto.timingSafeEqual(digest(String(given ?? '')), digest(expected));
    // Check both every time, so the reply does not reveal which one was wrong.
    const userOk = matches(username, adminUsername);
    const passwordOk = matches(password, adminPassword);
    if (!userOk || !passwordOk) fail('Wrong username or password', 401);
    const expires = String(Date.now() + TTL_MS);
    return `${expires}.${sign(expires)}`;
}

function requireAdmin(req, res, next) {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    const [expires, signature] = token.split('.');
    const valid = expires && signature
        && crypto.timingSafeEqual(digest(signature), digest(sign(expires)))
        && Number(expires) > Date.now();
    if (!valid) fail('Please sign in again', 401);
    next();
}

module.exports = { login, requireAdmin };
