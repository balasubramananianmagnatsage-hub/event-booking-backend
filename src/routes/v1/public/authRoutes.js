const AuthController = require('../../../controllers/AuthController');
const AuthValidation = require('../../../validations/AuthValidation');

// Mounted at /api/v1/_o/auth
// refresh-token and logout are public: they use the refresh token, since the
// access token may already have expired.
module.exports = async (fastify) => {
    fastify.post('/register', { schema: AuthValidation.register }, AuthController.register);
    fastify.post('/verify-email', { schema: AuthValidation.verifyEmail }, AuthController.verifyEmail);
    fastify.post('/resend-otp', { schema: AuthValidation.resendOtp }, AuthController.resendOtp);
    fastify.post('/login', { schema: AuthValidation.login }, AuthController.login);
    fastify.post('/google', { schema: AuthValidation.google }, AuthController.google);
    fastify.post('/refresh-token', { schema: AuthValidation.refreshToken }, AuthController.refreshToken);
    fastify.post('/logout', { schema: AuthValidation.logout }, AuthController.logout);
    fastify.post('/forgot-password', { schema: AuthValidation.forgotPassword }, AuthController.forgotPassword);
    fastify.post('/reset-password', { schema: AuthValidation.resetPassword }, AuthController.resetPassword);
};
