const CmsController = require('@controllers/admin/CmsController');
const CmsValidation = require('@validations/CmsValidation');
const authorize = require('@hooks/authorize-permission.hook');
const { PERMISSIONS } = require('@constants/permissions');

// Mounted at /api/v1/admin/_oa/coupons (admin token checked in admin/private/index.js).
// Paths here are relative to that prefix: '/' is /coupons, '/:id' is /coupons/:id.
module.exports = async (fastify) => {
    const can = (permission) => ({ onRequest: [authorize(permission)] });

    fastify.get('/', { ...can(PERMISSIONS.CMS_VIEW), schema: CmsValidation.listCmsPages }, CmsController.listCmsPages);
    fastify.post('/', { ...can(PERMISSIONS.CMS_CREATE), schema: CmsValidation.createCmsPage }, CmsController.createCmsPage);
    fastify.get('/:id', { ...can(PERMISSIONS.CMS_VIEW), schema: CmsValidation.cmsPageId }, CmsController.getCmsPage);
    fastify.put('/:id', { ...can(PERMISSIONS.CMS_UPDATE), schema: CmsValidation.updateCmsPage }, CmsController.updateCmsPage);
    fastify.delete('/:id', { ...can(PERMISSIONS.CMS_DELETE), schema: CmsValidation.cmsPageId }, CmsController.deleteCmsPage);
};
