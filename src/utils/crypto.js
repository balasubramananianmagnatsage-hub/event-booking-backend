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

// ─── Encryption at rest (AES-256-GCM) ────────────────────────────────
// For secrets the app must read back later, such as the SMTP password in
// settings. Passwords users log in with are hashed instead (utils/password.js).
//
// The key comes from ENCRYPTION_KEY. Changing it makes stored secrets
// unreadable, so they have to be entered again.

const encryptionKey = () => {
    const source = process.env.ENCRYPTION_KEY || process.env.JWT_ACCESS_SECRET;
    if (!source) throw new Error('ENCRYPTION_KEY is not set');
    return crypto.createHash('sha256').update(source).digest(); // 32 bytes
};

/** "iv.tag.ciphertext", base64url parts */
const encrypt = (plainText) => {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv);
    const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
    return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64url')).join('.');
};

/** Reverses encrypt(). Throws if the value was changed or the key is different. */
const decrypt = (value) => {
    const [iv, tag, encrypted] = String(value).split('.').map((part) => Buffer.from(part, 'base64url'));
    const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
};

module.exports = { sha256, randomToken, randomDigits, safeEqual, encrypt, decrypt };
