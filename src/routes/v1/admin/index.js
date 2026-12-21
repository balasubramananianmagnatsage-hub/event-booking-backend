// Mounted at /api/v1/admin
module.exports = async (fastify) => {
    fastify.register(require('./public'), { prefix: '/_o' });
    fastify.register(require('./private'), { prefix: '/_oa' });
};
