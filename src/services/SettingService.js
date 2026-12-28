const SettingModel = require('@models/Setting');
const AppError = require('@utils/app-error');
const StorageService = require('@services/integrations/StorageService');
const { DATE_FORMATS, CURRENCIES } = require('@constants/index');

const { IMAGE_FOLDER } = SettingModel;
const MAX_IMAGE_BYTES = 1024 * 1024; // logos: 1 MB each

// Choices for the Settings form dropdowns
const options = () => ({
    dateFormats: Object.entries(DATE_FORMATS).map(([value, { example }]) => ({ value, example })),
    currencies: Object.entries(CURRENCIES).map(([code, { symbol, name }]) => ({ code, symbol, name })),
});

class SettingService {
    /** Admin Settings screen: every setting (SMTP password as smtpPasswordSet only) and the dropdown choices */
    async getForAdmin() {
        const settings = await SettingModel.getSingleton();
        return { settings, options: options() };
    }

    /** Customer website: branding, social links, currency, date format, support contacts */
    async getPublic() {
        const settings = await SettingModel.getSingleton();
        return settings.toPublicJSON();
    }

    /**
     * Saves only the fields sent.
     *   smtpPassword: saved encrypted; "" removes it
     *   removeImages: ["logo", "linkedinLogo", "instagramLogo"] to clear those images
     *   uploads:      new images from the form, each with `field` = logo | linkedinLogo | instagramLogo
     * New files are written only after the data is valid; replaced files are deleted after saving.
     */
    async update({ smtpPassword, removeImages = [], ...fields }, { uploads = [], adminId } = {}) {
        const settings = await SettingModel.getSingleton();

        const seen = new Set();
        for (const upload of uploads) {
            if (seen.has(upload.field)) throw AppError.badRequest(`Send only one file in "${upload.field}"`, 'TOO_MANY_FILES');
            seen.add(upload.field);
            if (upload.buffer.length > MAX_IMAGE_BYTES) {
                throw new AppError(413, `${upload.field} must be under 1 MB`, 'FILE_TOO_LARGE', [{ field: upload.field, message: 'Must be under 1 MB' }]);
            }
        }

        // An empty value clears an optional field (forms send "" for an emptied box)
        for (const [name, value] of Object.entries(fields)) settings[name] = value === '' ? null : value;
        if (smtpPassword !== undefined) settings.setSmtpPassword(smtpPassword);
        settings.updatedBy = adminId;

        // Files that stop being used, deleted once the save succeeds
        const oldFiles = [];
        for (const field of removeImages) {
            if (settings[field]) oldFiles.push(settings[field]);
            settings[field] = null;
        }

        await settings.validate(); // before writing any file
        const saved = await StorageService.writeImages(uploads, IMAGE_FOLDER);
        saved.forEach((file, i) => {
            const { field } = uploads[i];
            if (settings[field]) oldFiles.push(settings[field]);
            settings[field] = file.name;
        });

        try {
            await settings.save();
        } catch (err) {
            await StorageService.deleteMany(IMAGE_FOLDER, saved.map((file) => file.name));
            throw err;
        }
        await StorageService.deleteMany(IMAGE_FOLDER, oldFiles);
        return { settings, options: options() };
    }

    /** SMTP login saved in Settings, for EmailService: { user, pass }, or null when not set */
    async getSmtpCredentials() {
        const settings = await SettingModel.getSingleton();
        if (!settings.smtpEmail || !settings.smtpPasswordSet) return null;
        return { user: settings.smtpEmail, pass: settings.getSmtpPassword() };
    }
}

module.exports = new SettingService();
