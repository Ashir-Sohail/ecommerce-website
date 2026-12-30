const crypto = require('crypto');
const { promisify } = require('util');
const { adminUsername, adminPassword } = require('./config');
const { Setting } = require('./models');
const { fail } = require('./validate');

const secret = crypto.randomBytes(32); // a restart signs admins out
const TTL_MS = 8 * 60 * 60 * 1000;
const scrypt = promisify(crypto.scrypt);

const sign = (data) => crypto.createHmac('sha256', secret).update(data).digest('base64url');
const digest = (value) => crypto.createHash('sha256').update(value).digest();

async function credentials() {
    const [savedUsername, savedPassword] = await Promise.all([
        Setting.findByPk('adminUsername'),
        Setting.findByPk('adminPasswordHash'),
    ]);
    return { username: savedUsername?.value || adminUsername, passwordHash: savedPassword?.value || '' };
}

async function passwordMatches(given, current) {
    if (current.passwordHash) {
        const [scheme, saltText, keyText] = current.passwordHash.split(':');
        if (scheme !== 'scrypt' || !saltText || !keyText) return false;
        const salt = Buffer.from(saltText, 'base64url');
        const expected = Buffer.from(keyText, 'base64url');
        if (expected.length !== 32) return false;
        const actual = await scrypt(String(given ?? ''), salt, 32);
        return crypto.timingSafeEqual(actual, expected);
    }
    return Boolean(adminPassword) && crypto.timingSafeEqual(digest(String(given ?? '')), digest(adminPassword));
}

async function login(username, password) {
    const current = await credentials();
    if (!current.passwordHash && !adminPassword) fail('Admin is disabled. Set ADMIN_PASSWORD (8+ characters) in .env and restart.', 503);
    // Check both every time, so the reply does not reveal which one was wrong.
    const userOk = crypto.timingSafeEqual(digest(String(username ?? '')), digest(current.username));
    const passwordOk = await passwordMatches(password, current);
    if (!userOk || !passwordOk) fail('Wrong username or password', 401);
    const expires = String(Date.now() + TTL_MS);
    return `${expires}.${sign(expires)}`;
}

async function getProfile() {
    const current = await credentials();
    return { username: current.username };
}

async function updateProfile({ currentPassword, username, password }) {
    const current = await credentials();
    if (!await passwordMatches(currentPassword, current)) fail('Current password is incorrect', 401);
    await Setting.upsert({ key: 'adminUsername', value: username });
    if (password) {
        const salt = crypto.randomBytes(16);
        const key = await scrypt(password, salt, 32);
        await Setting.upsert({ key: 'adminPasswordHash', value: `scrypt:${salt.toString('base64url')}:${key.toString('base64url')}` });
    }
    return { username };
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

module.exports = { login, requireAdmin, getProfile, updateProfile };
