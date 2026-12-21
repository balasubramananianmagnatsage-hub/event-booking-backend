const authenticateAdmin = require('../../../../hooks/authenticate-admin.hook');

// Mounted at /api/v1/admin/_oa: every route here needs an admin access token.
// The hook sets request.admin to the signed-in Admin.
module.exports = async (fastify) => {
    fastify.addHook('onRequest', authenticateAdmin);

    fastify.register(require('./authRoutes'), { prefix: '/auth' });
};
