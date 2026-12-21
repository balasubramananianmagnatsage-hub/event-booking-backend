// Mounted at /api/v1/_o: customer routes anyone can call, no token needed
module.exports = async (fastify) => {
    fastify.register(require('./authRoutes'), { prefix: '/auth' });
};
