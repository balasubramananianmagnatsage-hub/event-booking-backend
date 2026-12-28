const SettingController = require('@controllers/admin/SettingController');
const SettingValidation = require('@validations/SettingValidation');
const authorize = require('@hooks/authorize-permission.hook');
const parseMultipart = require('@hooks/parse-multipart.hook');
const { PERMISSIONS } = require('@constants/permissions');

// Mounted at /api/v1/admin/_oa/settings (admin token checked in admin/private/index.js).
// One settings document for the whole platform: read it, or change fields of it.
module.exports = async (fastify) => {
    const manage = { onRequest: [authorize(PERMISSIONS.SETTINGS_MANAGE)] };
    const withImages = { preValidation: parseMultipart({ fileField: SettingValidation.IMAGE_FIELDS, maxFiles: 3 }) };

    fastify.get('/', manage, SettingController.getSettings);
    fastify.put('/', { ...manage, ...withImages, schema: SettingValidation.updateSettings }, SettingController.updateSettings);
};
