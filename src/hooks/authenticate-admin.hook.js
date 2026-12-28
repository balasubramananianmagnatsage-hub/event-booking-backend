const Admin = require('../models/Admin');
const AppError = require('../utils/app-error');
const { ADMIN_STATUS, TOKEN_ROLE } = require('../constants');
const { verifyBearerToken, assertIssuedAfterPasswordChange } = require('./authenticate.hook');

// onRequest hook for admin routes: sets request.admin to the Admin document,
// with its role loaded so permission checks work
const authenticateAdmin = async (request) => {
    const payload = verifyBearerToken(request, TOKEN_ROLE.ADMIN);

    const admin = await Admin.findById(payload.sub).populate('role');
    if (!admin) throw AppError.unauthorized('Account no longer exists', 'TOKEN_INVALID');

    assertIssuedAfterPasswordChange(payload, admin);

    if (admin.status !== ADMIN_STATUS.ACTIVE) {
        throw AppError.forbidden('Your admin account is inactive', 'ACCOUNT_INACTIVE');
    }

    request.admin = admin;
};

module.exports = authenticateAdmin;
