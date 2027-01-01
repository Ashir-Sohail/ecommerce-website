// Password hashing shared by the admin and customer accounts (Node's built-in scrypt).
const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);

async function hashPassword(password) {
    const salt = crypto.randomBytes(16);
    const key = await scrypt(password, salt, 32);
    return `scrypt:${salt.toString('base64url')}:${key.toString('base64url')}`;
}

async function verifyPassword(password, stored) {
    const [scheme, saltText, keyText] = String(stored).split(':');
    if (scheme !== 'scrypt' || !saltText || !keyText) return false;
    const expected = Buffer.from(keyText, 'base64url');
    if (expected.length !== 32) return false;
    const actual = await scrypt(String(password ?? ''), Buffer.from(saltText, 'base64url'), 32);
    return crypto.timingSafeEqual(actual, expected);
}

module.exports = { hashPassword, verifyPassword };
