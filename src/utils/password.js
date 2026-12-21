const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const AppError = require('./app-error');

const SALT_ROUNDS = 12;

const hashPassword = (plain) => bcrypt.hash(plain, SALT_ROUNDS);

const comparePassword = (plain, hash) => {
    if (!plain || !hash) return Promise.resolve(false);
    return bcrypt.compare(plain, hash);
};

// Length limits are checked by the route schema; this adds the strength rule
const assertStrongPassword = (plain, field = 'password') => {
    if (!/[A-Za-z]/.test(plain) || !/\d/.test(plain)) {
        const message = 'Password must contain at least one letter and one number';
        throw new AppError(422, message, 'WEAK_PASSWORD', [{ field, message }]);
    }
};

// Hash of a random value, compared against when no account matches the email,
// so a login for an unknown email takes as long as one with a wrong password
let dummyHash = null;
const getDummyHash = async () => {
    dummyHash = dummyHash || (await hashPassword(crypto.randomUUID()));
    return dummyHash;
};

module.exports = { hashPassword, comparePassword, assertStrongPassword, getDummyHash };
