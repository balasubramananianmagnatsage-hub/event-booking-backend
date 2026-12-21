const User = require('../models/User');
const AppError = require('../utils/app-error');
const { USER_STATUS, TOKEN_ROLE } = require('../constants');

// Reads "Authorization: Bearer <token>" and returns the verified JWT payload
const verifyBearerToken = (request, expectedRole) => {
    const [scheme, token] = (request.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
        throw AppError.unauthorized('Access token is required', 'TOKEN_MISSING');
    }

    let payload;
    try {
        payload = request.server.jwt.verify(token);
    } catch (err) {
        if (/EXPIRED/.test(err.code)) {
            throw AppError.unauthorized('Access token has expired', 'TOKEN_EXPIRED');
        }
        throw AppError.unauthorized('Invalid access token', 'TOKEN_INVALID');
    }

    if (payload.role !== expectedRole) {
        throw AppError.unauthorized('Invalid access token', 'TOKEN_INVALID');
    }
    return payload;
};

// Tokens issued before a password change are no longer accepted
const assertIssuedAfterPasswordChange = (payload, account) => {
    if (account.passwordChangedAt && payload.iat * 1000 < account.passwordChangedAt.getTime()) {
        throw AppError.unauthorized('Session expired. Please log in again', 'TOKEN_REVOKED');
    }
};

// onRequest hook for customer routes: sets request.user to the User document
const authenticate = async (request) => {
    const payload = verifyBearerToken(request, TOKEN_ROLE.CUSTOMER);

    const user = await User.findById(payload.sub);
    if (!user) throw AppError.unauthorized('Account no longer exists', 'TOKEN_INVALID');

    assertIssuedAfterPasswordChange(payload, user);

    if (user.status !== USER_STATUS.ACTIVE) {
        throw AppError.forbidden('Your account is not active', 'ACCOUNT_NOT_ACTIVE');
    }

    request.user = user;
};

module.exports = authenticate;
module.exports.verifyBearerToken = verifyBearerToken;
module.exports.assertIssuedAfterPasswordChange = assertIssuedAfterPasswordChange;
