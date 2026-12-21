const fp = require('fastify-plugin');

// Not global: a route opts in with `config: { rateLimit: { max, timeWindow } }`
module.exports = fp(async (fastify) => {
    await fastify.register(require('@fastify/rate-limit'), { global: false });
});
