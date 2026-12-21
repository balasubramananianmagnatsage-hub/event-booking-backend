const AuthService = require('../services/AuthService');
const { success } = require('../utils/api-response');
const requestContext = require('../utils/request-context');

const register = async (request, reply) => {
    const user = await AuthService.register(request.body, requestContext(request));
    return success(reply, {
        statusCode: 201,
        message: 'Registration successful. Enter the code sent to your email to verify your account',
        data: { user },
    });
};

const verifyEmail = async (request, reply) => {
    const data = await AuthService.verifyEmail(request.body, requestContext(request));
    return success(reply, { message: 'Email verified successfully', data });
};

const resendOtp = async (request, reply) => {
    await AuthService.resendOtp(request.body, requestContext(request));
    return success(reply, {
        message: 'If the account exists and is not yet verified, a new code has been sent',
    });
};

const login = async (request, reply) => {
    const data = await AuthService.login(request.body, requestContext(request));
    return success(reply, { message: 'Login successful', data });
};

const google = async (request, reply) => {
    const data = await AuthService.loginWithGoogle(request.body, requestContext(request));
    return success(reply, { statusCode: data.isNewUser ? 201 : 200, message: 'Login successful', data });
};

const refreshToken = async (request, reply) => {
    const data = await AuthService.refreshToken(request.body, requestContext(request));
    return success(reply, { message: 'Token refreshed', data });
};

const logout = async (request, reply) => {
    await AuthService.logout(request.body);
    return success(reply, { message: 'Logged out successfully' });
};

const forgotPassword = async (request, reply) => {
    await AuthService.forgotPassword(request.body, requestContext(request));
    return success(reply, {
        message: 'If an account exists for this email, a password reset code has been sent',
    });
};

const resetPassword = async (request, reply) => {
    await AuthService.resetPassword(request.body);
    return success(reply, { message: 'Password reset successfully. Please log in with your new password' });
};

const changePassword = async (request, reply) => {
    const data = await AuthService.changePassword(request.user._id, request.body, requestContext(request));
    return success(reply, { message: 'Password changed successfully', data });
};

const me = async (request, reply) => success(reply, { data: { user: request.user } });

module.exports = {
    register,
    verifyEmail,
    resendOtp,
    login,
    google,
    refreshToken,
    logout,
    forgotPassword,
    resetPassword,
    changePassword,
    me,
};
