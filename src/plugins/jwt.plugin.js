const fp = require('fastify-plugin');
const jwtConfig = require('../config/jwt');

// Adds fastify.jwt, used to sign and verify access tokens
module.exports = fp(async (fastify) => {
    if (!jwtConfig.secret || jwtConfig.secret.length < 32) {
        throw new Error('JWT_ACCESS_SECRET must be set to at least 32 characters. See .env.sample');
    }
    await fastify.register(require('@fastify/jwt'), jwtConfig);
});
