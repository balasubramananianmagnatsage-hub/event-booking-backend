const { BaseModel, createSchema, createModel } = require('./base');
const storage = require('../config/storage');
const { encrypt, decrypt } = require('../utils/crypto');
const { DATE_FORMATS, CURRENCIES } = require('../constants');

const SINGLETON_KEY = 'global';
const IMAGE_FOLDER = 'settings'; // public: uploads/settings
const PHONE_PATTERN = /^\+?[0-9][0-9 -]{5,18}[0-9]$/;
const URL_PATTERN = /^https?:\/\/[^\s]+$/i;

// Image fields: the file name is stored, the URL is added to API responses
const IMAGE_FIELDS = Object.freeze({ logo: 'logoUrl', linkedinLogo: 'linkedinLogoUrl', instagramLogo: 'instagramLogoUrl' });

// Platform settings (admin › Settings). There is exactly ONE document, with
// key "global": read it with Setting.getSingleton(), never create another.
const settingSchema = createSchema(
    {
        key: { type: String, default: SINGLETON_KEY, immutable: true },

        // ---- Branding ----
        platformName: { type: String, trim: true, minlength: 2, maxlength: 100, default: () => process.env.APP_NAME || 'Event Booking' },
        logo: { type: String, default: null }, // file name in uploads/settings

        // ---- Outgoing email (SMTP login) ----
        smtpEmail: { type: String, trim: true, lowercase: true, maxlength: 254, default: null },
        // AES-256-GCM encrypted (utils/crypto). Never sent in API responses:
        // responses carry smtpPasswordSet: true/false instead.
        smtpPasswordEncrypted: { type: String, default: null },

        // ---- Social links (footer) ----
        linkedinLink: { type: String, trim: true, maxlength: 300, default: null, match: [URL_PATTERN, 'LinkedIn link must start with http:// or https://'] },
        linkedinLogo: { type: String, default: null },
        instagramLink: { type: String, trim: true, maxlength: 300, default: null, match: [URL_PATTERN, 'Instagram link must start with http:// or https://'] },
        instagramLogo: { type: String, default: null },

        // ---- Regional ----
        currency: { type: String, enum: Object.keys(CURRENCIES), default: 'INR' },
        dateFormat: { type: String, enum: Object.keys(DATE_FORMATS), default: 'DD/MM/YYYY' },

        // ---- Support (shown to customers) ----
        supportEmail: { type: String, trim: true, lowercase: true, maxlength: 254, default: null },
        supportPhone: { type: String, trim: true, default: null, match: [PHONE_PATTERN, 'Support phone must be a phone number, e.g. +91 98900 41122'] },

        updatedBy: { type: 'ObjectId', ref: 'Admin', default: null },
        // createdAt / updatedAt are added by createSchema (timestamps)
    },
    {
        hidden: ['key', 'smtpPasswordEncrypted'],
        jsonVirtuals: ['logoUrl', 'linkedinLogoUrl', 'instagramLogoUrl', 'currencySymbol', 'smtpPasswordSet'],
    }
);

settingSchema.index({ key: 1 }, { unique: true }); // guarantees a single document

const imageUrl = (name) => (name ? `${storage.publicPrefix}${IMAGE_FOLDER}/${name}` : null);

class SettingModel extends BaseModel {
    /** The settings document, created with the defaults the first time it is read */
    static getSingleton() {
        return this.findOneAndUpdate(
            { key: SINGLETON_KEY },
            { $setOnInsert: { key: SINGLETON_KEY } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );
    }

    get logoUrl() {
        return imageUrl(this.logo);
    }

    get linkedinLogoUrl() {
        return imageUrl(this.linkedinLogo);
    }

    get instagramLogoUrl() {
        return imageUrl(this.instagramLogo);
    }

    get currencySymbol() {
        return CURRENCIES[this.currency]?.symbol || this.currency;
    }

    get smtpPasswordSet() {
        return Boolean(this.smtpPasswordEncrypted);
    }

    /** Stores the password encrypted; an empty value removes it */
    setSmtpPassword(password) {
        this.smtpPasswordEncrypted = password ? encrypt(password) : null;
    }

    /** The SMTP password in plain text, for sending mail only. null if not set. */
    getSmtpPassword() {
        return this.smtpPasswordEncrypted ? decrypt(this.smtpPasswordEncrypted) : null;
    }

    /** What the customer website needs: no SMTP details, no admin fields */
    toPublicJSON() {
        return {
            platformName: this.platformName,
            logoUrl: this.logoUrl,
            linkedinLink: this.linkedinLink,
            linkedinLogoUrl: this.linkedinLogoUrl,
            instagramLink: this.instagramLink,
            instagramLogoUrl: this.instagramLogoUrl,
            currency: this.currency,
            currencySymbol: this.currencySymbol,
            dateFormat: this.dateFormat,
            supportEmail: this.supportEmail,
            supportPhone: this.supportPhone,
        };
    }
}

const Setting = createModel('Setting', settingSchema, SettingModel);

Setting.IMAGE_FOLDER = IMAGE_FOLDER;
Setting.IMAGE_FIELDS = IMAGE_FIELDS;

module.exports = Setting;
