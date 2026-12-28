const UserController = require('@controllers/admin/UserController');
const UserValidation = require('@validations/UserValidation');
const authorize = require('@hooks/authorize-permission.hook');
const { PERMISSIONS } = require('@constants/permissions');

// Mounted at /api/v1/admin/_oa/users (admin token checked in admin/private/index.js).
// Paths here are relative to that prefix: '/' is /users, '/:id' is /users/:id.
module.exports = async (fastify) => {
    const can = (permission) => ({ onRequest: [authorize(permission)] });
    fastify.get('/', { ...can(PERMISSIONS.USER_VIEW), schema: UserValidation.listUsers }, UserController.listUsers);
    fastify.get('/:id', { ...can(PERMISSIONS.USER_VIEW), schema: UserValidation.userId }, UserController.getUser);
    fastify.delete('/:id', { ...can(PERMISSIONS.USER_DELETE), schema: UserValidation.userId }, UserController.deleteUser);
    fastify.put('/status/:id', { ...can(PERMISSIONS.USER_UPDATE), schema: UserValidation.changeStatus }, UserController.changeStatus);
};
