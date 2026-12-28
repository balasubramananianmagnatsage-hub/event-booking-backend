const env = require('../config/environment');
const Admin = require('../models/Admin');
const AdminRefreshToken = require('../models/AdminRefreshToken');
const AppError = require('../utils/app-error');
const { hashPassword, comparePassword, assertStrongPassword, getDummyHash } = require('../utils/password');
const { ADMIN_STATUS, OTP_PURPOSE, TOKEN_ROLE } = require('../constants');
const TokenService = require('./integrations/TokenService');
const OtpService = require('./integrations/OtpService');
const EmailService = require('./integrations/EmailService');

// Admin authentication. `ctx` is built by the controller: { jwt, log, ip, userAgent }.

const normalizeEmail = (email) => String(email).trim().toLowerCase();

const issueTokens = (admin, ctx) =>
    TokenService.issueTokenPair({
        jwt: ctx.jwt,
        Model: AdminRefreshToken,
        ownerId: admin._id,
        role: TOKEN_ROLE.ADMIN,
        refreshDays: env.jwt.adminRefreshExpiresInDays,
        ctx,
    });

const assertActive = (admin) => {
    if (admin.status !== ADMIN_STATUS.ACTIVE) {
        throw AppError.forbidden('Your admin account is inactive', 'ACCOUNT_INACTIVE');
    }
};

const login = async ({ email, password }, ctx) => {
    email = normalizeEmail(email);

    const admin = await Admin.findByEmail(email, { withPassword: true });
    const passwordMatches = await comparePassword(password, admin?.password || (await getDummyHash()));

    if (!admin || !passwordMatches) {
        throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }
    assertActive(admin);

    admin.lastLoginAt = new Date();
    await admin.save();
    // Send the role's name so the panel can show it (permissions are not sent)
    await admin.populate('role', 'name slug isActive');

    return { admin, ...(await issueTokens(admin, ctx)) };
};

const refreshToken = async ({ refreshToken: token }, ctx) => {
    const adminId = await TokenService.consumeRefreshToken(AdminRefreshToken, token);

    const admin = await Admin.findById(adminId);
    if (!admin || admin.status !== ADMIN_STATUS.ACTIVE) {
        throw AppError.unauthorized('Invalid or expired refresh token', 'REFRESH_TOKEN_INVALID');
    }

    return issueTokens(admin, ctx);
};

const logout = async ({ refreshToken: token }) => {
    await TokenService.revokeRefreshToken(AdminRefreshToken, token);
};

// Answers the same way whether or not the email exists
const forgotPassword = async ({ email }, ctx) => {
    email = normalizeEmail(email);

    const admin = await Admin.findByEmail(email);
    if (!admin || admin.status !== ADMIN_STATUS.ACTIVE) return;

    let code;
    try {
        code = await OtpService.issue(email, OTP_PURPOSE.ADMIN_PASSWORD_RESET);
    } catch (err) {
        if (err.code === 'OTP_COOLDOWN') return;
        throw err;
    }

    try {
        await EmailService.sendPasswordResetOtp(email, admin.name, code);
    } catch (err) {
        ctx.log.error(err, 'Failed to send admin password reset email');
    }
};

const resetPassword = async ({ email, otp, password }) => {
    email = normalizeEmail(email);
    assertStrongPassword(password);

    const admin = await Admin.findByEmail(email);
    if (!admin) throw AppError.badRequest('Invalid or expired OTP', 'OTP_INVALID');

    await OtpService.verify(email, OTP_PURPOSE.ADMIN_PASSWORD_RESET, otp);

    admin.password = await hashPassword(password);
    admin.passwordChangedAt = new Date(Date.now() - 1000);
    await admin.save();

    await TokenService.revokeAll(AdminRefreshToken, admin._id);
};

module.exports = { login, refreshToken, logout, forgotPassword, resetPassword };
