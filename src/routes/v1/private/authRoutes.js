const AuthController = require('../../../controllers/AuthController');
const AuthValidation = require('../../../validations/AuthValidation');

// Mounted at /api/v1/_oa/auth (customer token checked in private/index.js)
module.exports = async (fastify) => {
    fastify.get('/me', AuthController.me);
    fastify.post(
        '/change-password',
        { schema: AuthValidation.changePassword, config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } },
        AuthController.changePassword
    );
};
