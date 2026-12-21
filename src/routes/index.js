const moment = require('moment');
const { success } = require('../utils/api-response');

const healthCheck = async (request, reply) =>
    success(reply, {
        message: 'Service is healthy',
        data: { uptimeSeconds: Math.round(process.uptime()), serverTime: moment.utc().toISOString() },
    });

const routes = async (fastify) => {
    fastify.get('/healthcheck', healthCheck);
    fastify.register(require('./v1'), { prefix: '/api/v1' });
};

module.exports = routes;
