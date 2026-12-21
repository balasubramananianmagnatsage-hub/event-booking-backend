// Mounted at /api/v1/admin/_o: admin routes called before signing in, no token needed
module.exports = async (fastify) => {
    fastify.register(require('./authRoutes'), { prefix: '/auth' });
};
