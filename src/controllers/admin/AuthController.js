const AdminAuthService = require('../../services/AdminAuthService');
const { success } = require('../../utils/api-response');
const requestContext = require('../../utils/request-context');

const login = async (request, reply) => {
    const data = await AdminAuthService.login(request.body, requestContext(request));
    return success(reply, { message: 'Login successful', data });
};

const refreshToken = async (request, reply) => {
    const data = await AdminAuthService.refreshToken(request.body, requestContext(request));
    return success(reply, { message: 'Token refreshed', data });
};

const logout = async (request, reply) => {
    await AdminAuthService.logout(request.body);
    return success(reply, { message: 'Logged out successfully' });
};

// request.admin already has its role loaded by the auth hook
const me = async (request, reply) => success(reply, { data: { admin: request.admin } });

const forgotPassword = async (request, reply) => {
    await AdminAuthService.forgotPassword(request.body, requestContext(request));
    return success(reply, {
        message: 'If an admin account exists for this email, a password reset code has been sent',
    });
};

const resetPassword = async (request, reply) => {
    await AdminAuthService.resetPassword(request.body);
    return success(reply, { message: 'Password reset successfully. Please log in with your new password' });
};

module.exports = { login, refreshToken, logout, me, forgotPassword, resetPassword };
