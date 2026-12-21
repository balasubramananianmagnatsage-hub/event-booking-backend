// What services need from the request, without depending on Fastify
const requestContext = (request) => ({
    jwt: request.server.jwt,
    log: request.log,
    ip: request.ip,
    userAgent: request.headers['user-agent'],
});

module.exports = requestContext;
