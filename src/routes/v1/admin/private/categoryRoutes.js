const CategoryController = require('@controllers/admin/CategoryController');
const CategoryValidation = require('@validations/CategoryValidation');
const authorize = require('@hooks/authorize-permission.hook');
const { PERMISSIONS } = require('@constants/permissions');

// Mounted at /api/v1/admin/_oa/categories (admin token checked in admin/private/index.js).
// Paths here are relative to that prefix: '/' is /categories, '/:id' is /categories/:id.
module.exports = async (fastify) => {
    const can = (permission) => ({ onRequest: [authorize(permission)] });

    fastify.get('/', { ...can(PERMISSIONS.CATEGORIES_VIEW), schema: CategoryValidation.listCategories }, CategoryController.listCategories);
    fastify.post('/', { ...can(PERMISSIONS.CATEGORIES_CREATE), schema: CategoryValidation.createCategory }, CategoryController.createCategory);
    fastify.get('/:id', { ...can(PERMISSIONS.CATEGORIES_VIEW), schema: CategoryValidation.categoryId }, CategoryController.getCategory);
    fastify.put('/:id', { ...can(PERMISSIONS.CATEGORIES_UPDATE), schema: CategoryValidation.updateCategory }, CategoryController.updateCategory);
    fastify.patch('/:id/status', { ...can(PERMISSIONS.CATEGORIES_UPDATE), schema: CategoryValidation.changeStatus }, CategoryController.changeStatus);
    fastify.delete('/:id', { ...can(PERMISSIONS.CATEGORIES_DELETE), schema: CategoryValidation.categoryId }, CategoryController.deleteCategory);
};
