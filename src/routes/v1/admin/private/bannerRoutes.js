const BannerController = require('@controllers/admin/BannerController');
const BannerValidation = require('@validations/BannerValidation');
const authorize = require('@hooks/authorize-permission.hook');
const { PERMISSIONS } = require('@constants/permissions');
const parseMultipart = require('@hooks/parse-multipart.hook');

// Mounted at /api/v1/admin/_oa/events (admin token checked in admin/private/index.js).
// Paths here are relative to that prefix: '/' is /events, '/:id' is /events/:id.
// Create and update take JSON, or form-data with image files in the `images` field.
module.exports = async (fastify) => {
    const can = (permission) => ({ onRequest: [authorize(permission)] });
    const withImages = { preValidation: parseMultipart({ fileField: 'images' }) };

    fastify.get('/', { ...can(PERMISSIONS.BANNERS_VIEW), schema: BannerValidation.listBanners }, BannerController.listBanners);
    fastify.post('/', { ...can(PERMISSIONS.BANNERS_CREATE), ...withImages, schema: BannerValidation.createBanner }, BannerController.createBanner);
    fastify.get('/:id', { ...can(PERMISSIONS.BANNERS_VIEW), schema: BannerValidation.bannerId }, BannerController.getBanner);
    fastify.put('/:id', { ...can(PERMISSIONS.BANNERS_UPDATE), ...withImages, schema: BannerValidation.updateBanner }, BannerController.updateBanner);
    fastify.put('/status/:id', { ...can(PERMISSIONS.BANNERS_UPDATE), schema: BannerValidation.changeStatus }, BannerController.changeStatus);
    fastify.delete('/:id', { ...can(PERMISSIONS.BANNERS_DELETE), schema: BannerValidation.bannerId }, BannerController.deleteBanner);

};
