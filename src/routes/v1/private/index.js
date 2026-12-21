const authenticate = require('../../../hooks/authenticate.hook');

// Mounted at /api/v1/_oa: every route here needs a customer access token.
// The hook sets request.user to the signed-in User.
module.exports = async (fastify) => {
    fastify.addHook('onRequest', authenticate);

    fastify.register(require('./authRoutes'), { prefix: '/auth' });
};
