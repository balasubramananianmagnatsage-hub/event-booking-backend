const AuthController = require('../../../../controllers/admin/AuthController');
const AuthValidation = require('../../../../validations/AuthValidation');

// Mounted at /api/v1/admin/_o/auth: admin sign-in routes, called before an admin has a token.
module.exports = async (fastify) => {
    fastify.post('/login', { schema: AuthValidation.login }, AuthController.login);
    fastify.post('/refresh-token', { schema: AuthValidation.refreshToken }, AuthController.refreshToken);
    fastify.post('/logout', { schema: AuthValidation.logout }, AuthController.logout);
    fastify.post('/forgot-password', { schema: AuthValidation.forgotPassword }, AuthController.forgotPassword);
    fastify.post('/reset-password', { schema: AuthValidation.resetPassword }, AuthController.resetPassword);
};
