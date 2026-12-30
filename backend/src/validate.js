class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const fail = (message, status = 400) => {
    throw new HttpError(status, message);
};

function text(value, label, { min = 1, max = 200 } = {}) {
    const v = typeof value === 'string' ? value.trim() : '';
    if (v.length < min) fail(min > 1 ? `${label} must be at least ${min} characters` : `${label} is required`);
    if (v.length > max) fail(`${label} must be ${max} characters or fewer`);
    return v;
}

function int(value, label, { min = 0, max = 100000000 } = {}) {
    const v = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (!Number.isInteger(v) || v < min || v > max) fail(`${label} must be a whole number from ${min} to ${max}`);
    return v;
}

function email(value) {
    const v = text(value, 'Email', { max: 150 }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) fail('Enter a valid email address');
    return v;
}

// Local path or https URL only; blocks javascript: and data: values.
function imageUrl(value) {
    const v = typeof value === 'string' ? value.trim() : '';
    if (v && !/^(\/(?!\/)|https:\/\/)[^\s"'<>\\]*$/.test(v)) fail('Image must be an https link or an uploaded file');
    if (v.length > 500) fail('Image link is too long');
    return v;
}

const slugify = (value) =>
    value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';

module.exports = { HttpError, fail, text, int, email, imageUrl, slugify };
