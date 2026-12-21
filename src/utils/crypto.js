const crypto = require('crypto');

const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

const randomToken = (bytes = 48) => crypto.randomBytes(bytes).toString('base64url');

// Numeric code such as an OTP, e.g. "042917"
const randomDigits = (length = 6) =>
    String(crypto.randomInt(0, 10 ** length)).padStart(length, '0');

// Compares two strings in constant time
const safeEqual = (a, b) => {
    const bufA = Buffer.from(String(a));
    const bufB = Buffer.from(String(b));
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

module.exports = { sha256, randomToken, randomDigits, safeEqual };
