const authenticateAdmin = require('../../../../hooks/authenticate-admin.hook');

// Mounted at /api/v1/admin/_oa: every route here needs an admin access token.
// The hook sets request.admin to the signed-in Admin.
module.exports = async (fastify) => {
    fastify.addHook('onRequest', authenticateAdmin);

    fastify.register(require('./authRoutes'), { prefix: '/auth' });
    fastify.register(require('./eventRoutes'), { prefix: '/events' });
    fastify.register(require('./categoryRoutes'), { prefix: '/categories' });
    fastify.register(require('./venueRoutes'), { prefix: '/venues' });
    fastify.register(require('./uploadRoutes'), { prefix: '/uploads' });
    fastify.register(require('./ticketTypeRoutes'), { prefix: '/tickets' });
    fastify.register(require('./couponRoutes'), { prefix: '/coupons' });
    fastify.register(require('./organiserRoutes'), { prefix: '/organizers' });
    fastify.register(require('./userRoutes'), { prefix: '/users' });
    fastify.register(require('./settingRoutes'), { prefix: '/settings' });
    fastify.register(require('./bannerRoutes'), { prefix: '/banners' });
    fastify.register(require('./cmsRoutes'), { prefix: '/cms' });

};
