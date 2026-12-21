const AuthController = require('../../../controllers/AuthController');
const AuthValidation = require('../../../validations/AuthValidation');

// Per-IP limits for routes that can be brute-forced or that send emails
const limit = (max) => ({ rateLimit: { max, timeWindow: '15 minutes' } });

// Mounted at /api/v1/_o/auth
// refresh-token and logout are public: they use the refresh token, since the
// access token may already have expired.
module.exports = async (fastify) => {
    fastify.post('/register', { schema: AuthValidation.register, config: limit(10) }, AuthController.register);
    fastify.post('/verify-email', { schema: AuthValidation.verifyEmail, config: limit(20) }, AuthController.verifyEmail);
    fastify.post('/resend-otp', { schema: AuthValidation.resendOtp, config: limit(5) }, AuthController.resendOtp);
    fastify.post('/login', { schema: AuthValidation.login, config: limit(20) }, AuthController.login);
    fastify.post('/google', { schema: AuthValidation.google, config: limit(20) }, AuthController.google);
    fastify.post('/refresh-token', { schema: AuthValidation.refreshToken }, AuthController.refreshToken);
    fastify.post('/logout', { schema: AuthValidation.logout }, AuthController.logout);
    fastify.post('/forgot-password', { schema: AuthValidation.forgotPassword, config: limit(5) }, AuthController.forgotPassword);
    fastify.post('/reset-password', { schema: AuthValidation.resetPassword, config: limit(10) }, AuthController.resetPassword);
};
