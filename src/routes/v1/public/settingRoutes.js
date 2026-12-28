const SettingController = require('@controllers/admin/SettingController');

// Mounted at /api/v1/_o/settings: what the customer website shows in its header and
// footer (name, logo, social links, support contacts) and how it formats money and dates.
module.exports = async (fastify) => {
    fastify.get('/', SettingController.getPublicSettings);
};
