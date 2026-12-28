const env = require('../config/environment');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const AppError = require('../utils/app-error');
const { hashPassword, comparePassword, assertStrongPassword, getDummyHash } = require('../utils/password');
const { USER_STATUS, AUTH_PROVIDER, OTP_PURPOSE, TOKEN_ROLE } = require('../constants');
const TokenService = require('./integrations/TokenService');
const OtpService = require('./integrations/OtpService');
const EmailService = require('./integrations/EmailService');
const GoogleAuthService = require('./integrations/GoogleAuthService');

// Customer authentication. `ctx` is built by the controller: { jwt, log, ip, userAgent }.

const normalizeEmail = (email) => String(email).trim().toLowerCase();

// Set one second in the past: JWT `iat` is in whole seconds, so a token issued
// right after the change must still count as newer than it
const passwordChangedNow = () => new Date(Date.now() - 1000);

const issueTokens = (user, ctx) =>
    TokenService.issueTokenPair({
        jwt: ctx.jwt,
        Model: RefreshToken,
        ownerId: user._id,
        role: TOKEN_ROLE.CUSTOMER,
        refreshDays: env.jwt.refreshExpiresInDays,
        ctx,
    });

// Blocked accounts cannot sign in. A customer who deactivated their account
// reactivates it by signing in again.
const prepareLogin = (user) => {
    if (user.status === USER_STATUS.BLOCKED) {
        throw AppError.forbidden('Your account has been blocked. Please contact support', 'ACCOUNT_BLOCKED');
    }
    user.status = USER_STATUS.ACTIVE;
    user.lastLoginAt = new Date();
};

// Email failures are logged, not returned: the customer can ask for a new code
const sendMailSafely = async (ctx, sendFn) => {
    try {
        await sendFn();
    } catch (err) {
        ctx.log.error(err, 'Failed to send email');
    }
};

const register = async ({ name, email, mobile, password }, ctx) => {
    email = normalizeEmail(email);
    assertStrongPassword(password);

    const existing = await User.findByEmail(email);
    if (existing) {
        if (!existing.emailVerified) {
            throw AppError.conflict(
                'This email is registered but not yet verified. Please check your inbox for the verification code or request a new one',
                'EMAIL_NOT_VERIFIED'
            );
        }
        throw AppError.conflict('Email is already registered', 'EMAIL_TAKEN');
    }
    if (mobile && (await User.isMobileTaken(mobile))) {
        throw AppError.conflict('Mobile number is already registered', 'MOBILE_TAKEN');
    }

    const user = await User.create({
        name,
        email,
        mobile,
        password: await hashPassword(password),
        authProvider: AUTH_PROVIDER.LOCAL,
    });

    const code = await OtpService.issue(email, OTP_PURPOSE.EMAIL_VERIFICATION);
    await sendMailSafely(ctx, () => EmailService.sendVerificationOtp(email, user.name, code));

    return user;
};

// Verifying the email also signs the customer in
const verifyEmail = async ({ email, otp }, ctx) => {
    email = normalizeEmail(email);

    const user = await User.findByEmail(email);
    if (!user) throw AppError.badRequest('Invalid or expired OTP', 'OTP_INVALID');
    if (user.emailVerified) throw AppError.badRequest('Email is already verified', 'EMAIL_ALREADY_VERIFIED');

    await OtpService.verify(email, OTP_PURPOSE.EMAIL_VERIFICATION, otp);

    user.emailVerified = true;
    prepareLogin(user);
    await user.save();

    await sendMailSafely(ctx, () => EmailService.sendWelcome(email, user.name));

    return { user, ...(await issueTokens(user, ctx)) };
};

// Answers the same way whether or not the email exists
const resendOtp = async ({ email }, ctx) => {
    email = normalizeEmail(email);

    const user = await User.findByEmail(email);
    if (!user || user.emailVerified) return;

    const code = await OtpService.issue(email, OTP_PURPOSE.EMAIL_VERIFICATION);
    await sendMailSafely(ctx, () => EmailService.sendVerificationOtp(email, user.name, code));
};

const login = async ({ email, password }, ctx) => {
    email = normalizeEmail(email);

    const user = await User.findByEmail(email, { withPassword: true });
    const passwordMatches = await comparePassword(password, user?.password || (await getDummyHash()));

    if (!user || !passwordMatches) {
        throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }
    if (!user.emailVerified) {
        throw AppError.forbidden('Please verify your email before logging in', 'EMAIL_NOT_VERIFIED');
    }

    prepareLogin(user);
    await user.save();

    return { user, ...(await issueTokens(user, ctx)) };
};

const loginWithGoogle = async ({ idToken }, ctx) => {
    const profile = await GoogleAuthService.verifyIdToken(idToken);

    let user = await User.findOne({ googleId: profile.googleId });
    let isNewUser = false;

    if (!user) {
        user = await User.findByEmail(profile.email);
        if (user) {
            // Google has verified this email, so link the existing account to it
            user.googleId = profile.googleId;
            user.emailVerified = true;
            if (!user.profileImage) user.profileImage = profile.picture;
        } else {
            isNewUser = true;
            user = new User({
                name: profile.name,
                email: profile.email,
                googleId: profile.googleId,
                profileImage: profile.picture,
                emailVerified: true,
                authProvider: AUTH_PROVIDER.GOOGLE,
            });
        }
    }

    prepareLogin(user);
    await user.save();

    return { user, isNewUser, ...(await issueTokens(user, ctx)) };
};

// Rotates the refresh token: the old one stops working
const refreshToken = async ({ refreshToken: token }, ctx) => {
    const userId = await TokenService.consumeRefreshToken(RefreshToken, token);

    const user = await User.findById(userId);
    if (!user || !user.isActive) {
        throw AppError.unauthorized('Invalid or expired refresh token', 'REFRESH_TOKEN_INVALID');
    }

    return issueTokens(user, ctx);
};

const logout = async ({ refreshToken: token }) => {
    await TokenService.revokeRefreshToken(RefreshToken, token);
};

// Answers the same way whether or not the email exists
const forgotPassword = async ({ email }, ctx) => {
    email = normalizeEmail(email);

    const user = await User.findByEmail(email);
    if (!user) throw AppError.badRequest('No account found with this email', 'INVALID_EMAIL');
    if (user.status === USER_STATUS.BLOCKED) return;
    let code;
    try {
        code = await OtpService.issue(email, OTP_PURPOSE.PASSWORD_RESET);
    } catch (err) {
        if (err.code === 'OTP_COOLDOWN') return; // a code was just sent
        throw err;
    }
    await sendMailSafely(ctx, () => EmailService.sendPasswordResetOtp(email, user.name, code));
};

// Signs the customer out everywhere; they log in again with the new password
const resetPassword = async ({ email, otp, password }) => {
    email = normalizeEmail(email);
    assertStrongPassword(password);

    const user = await User.findByEmail(email);
    if (!user) throw AppError.badRequest('Invalid  Email', 'INVALID_EMAIL');

    // The code from forgot-password proves the person owns this email
    await OtpService.verify(email, OTP_PURPOSE.PASSWORD_RESET, otp);

    user.password = await hashPassword(password);
    user.passwordChangedAt = passwordChangedNow();
    user.emailVerified = true; // the OTP proves they own the email
    await user.save();

    await TokenService.revokeAll(RefreshToken, user._id);
};

// Signs out every other session and returns new tokens for this one
const changePassword = async (userId, { currentPassword, newPassword }, ctx) => {
    assertStrongPassword(newPassword, 'newPassword');

    const user = await User.findById(userId).select('+password');
    if (!user) throw AppError.unauthorized();

    if (!user.password) {
        throw AppError.badRequest(
            'Your account has no password yet. Use forgot password to set one',
            'NO_PASSWORD_SET'
        );
    }
    if (!(await comparePassword(currentPassword, user.password))) {
        throw AppError.badRequest('Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
    }
    if (await comparePassword(newPassword, user.password)) {
        throw AppError.badRequest('New password must be different from the current one', 'SAME_PASSWORD');
    }

    user.password = await hashPassword(newPassword);
    user.passwordChangedAt = passwordChangedNow();
    await user.save();

    await TokenService.revokeAll(RefreshToken, user._id);
    return issueTokens(user, ctx);
};

module.exports = {
    register,
    verifyEmail,
    resendOtp,
    login,
    loginWithGoogle,
    refreshToken,
    logout,
    forgotPassword,
    resetPassword,
    changePassword,
};
