const fp = require('fastify-plugin');
const { rateLimitPolicy } = require('../config/rate-limit');

// Applies the rate limits from config/rate-limit.js to every route.
//
// @fastify/rate-limit's own global mode would share one counter between all
// routes, so login attempts and ordinary page loads would use the same budget.
// Instead, each route is given its own limit as it is registered: this onRoute
// hook runs before @fastify/rate-limit's (it is added first) and fills in
// config.rateLimit, which makes @fastify/rate-limit keep a counter per route.
module.exports = fp(async (fastify) => {
    fastify.addHook('onRoute', (routeOptions) => {
        if (routeOptions.config?.rateLimit !== undefined) return; // the route set its own
        routeOptions.config = {
            ...routeOptions.config,
            rateLimit: rateLimitPolicy.configFor(routeOptions),
        };
    });

    await fastify.register(require('@fastify/rate-limit'), { global: false });
});
