const SettingService = require('@services/SettingService');
const { success } = require('@utils/api-response');

const getSettings = async (request, reply) => {
    const data = await SettingService.getForAdmin();
    return success(reply, { message: 'Settings fetched successfully', data });
};

// Accepts JSON or form-data; request.uploads holds the images (hooks/parse-multipart.hook.js)
const updateSettings = async (request, reply) => {
    const data = await SettingService.update(request.body, { uploads: request.uploads, adminId: request.admin._id });
    return success(reply, { message: 'Settings saved', data });
};

// Public: GET /api/v1/_o/settings
const getPublicSettings = async (request, reply) => {
    const settings = await SettingService.getPublic();
    return success(reply, { message: 'Settings fetched successfully', data: { settings } });
};

module.exports = { getSettings, updateSettings, getPublicSettings };
