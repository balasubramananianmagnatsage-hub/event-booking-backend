const AuthController = require('../../../../controllers/admin/AuthController');

// Mounted at /api/v1/admin/_oa/auth (admin token checked in admin/private/index.js)
module.exports = async (fastify) => {
    fastify.get('/me', AuthController.me);

};
