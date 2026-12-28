const AppError = require('../utils/app-error');

/**
 * Hook factory: lets the request through only if the signed-in admin's role has
 * the permission (or every one of several). Use it on routes under admin/private,
 * where request.admin is already set:
 *
 *   const authorize = require('../../../../hooks/authorize-permission.hook');
 *   const { PERMISSIONS } = require('../../../../constants/permissions');
 *
 *   fastify.post('/', { onRequest: [authorize(PERMISSIONS.EVENTS_CREATE)] }, EventController.create);
 *
 * Super Admin passes every check.
 */
const authorize = (...permissions) => {
    if (permissions.length === 0) throw new Error('authorize() needs at least one permission');

    return async (request) => {
        const { admin } = request;
        if (!admin) throw AppError.unauthorized('Access token is required', 'TOKEN_MISSING');

        const missing = permissions.filter((key) => !admin.hasPermission(key));
        if (missing.length > 0) {
            throw new AppError(
                403,
                'You do not have permission to perform this action',
                'PERMISSION_DENIED',
                missing.map((key) => ({ permission: key }))
            );
        }
    };
};

module.exports = authorize;
