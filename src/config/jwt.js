const env = require('./environment');

module.exports = {
    secret: env.jwt.accessSecret,
    sign: { expiresIn: env.jwt.accessExpiresIn },
};
