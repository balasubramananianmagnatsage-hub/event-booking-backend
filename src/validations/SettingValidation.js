// src/validations/SettingValidation.js
// Route schema for the admin Settings API (PUT /api/v1/admin/_oa/settings).
// Accepts JSON, or form-data with the images in the logo / linkedinLogo / instagramLogo fields.
// An empty string clears an optional field.

const V = require('@providers/ajvProvider');
const { DATE_FORMATS, CURRENCIES } = require('@constants/index');

const EMAIL_OR_EMPTY = '^$|^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$';
const URL_OR_EMPTY = '^$|^https?://\\S+$';
const PHONE_OR_EMPTY = '^$|^\\+?[0-9][0-9 -]{5,18}[0-9]$';
const IMAGE_FIELDS = ['logo', 'linkedinLogo', 'instagramLogo'];

module.exports = {
    IMAGE_FIELDS,

    /** PUT /settings: send only the fields to change */
    updateSettings: {
        body: V.schema({
            platformName: V.string().trim().min(2).max(100).label('Platform name'),

            smtpEmail: V.string().trim().lowercase().max(254).pattern(EMAIL_OR_EMPTY).label('SMTP email')
                .message({ pattern: 'SMTP email must be a valid email address' }),
            // Not trimmed: spaces can be part of a password. "" removes the saved password.
            smtpPassword: V.string().max(200).label('SMTP password'),

            linkedinLink: V.string().trim().max(300).pattern(URL_OR_EMPTY).label('LinkedIn link')
                .message({ pattern: 'LinkedIn link must start with http:// or https://' }),
            instagramLink: V.string().trim().max(300).pattern(URL_OR_EMPTY).label('Instagram link')
                .message({ pattern: 'Instagram link must start with http:// or https://' }),

            currency: V.string().trim().uppercase().enum(Object.keys(CURRENCIES)).label('Currency'),
            dateFormat: V.string().trim().enum(Object.keys(DATE_FORMATS)).label('Date format'),

            supportEmail: V.string().trim().lowercase().max(254).pattern(EMAIL_OR_EMPTY).label('Support email')
                .message({ pattern: 'Support email must be a valid email address' }),
            supportPhone: V.string().trim().pattern(PHONE_OR_EMPTY).label('Support phone')
                .message({ pattern: 'Support phone must be a phone number, e.g. +91 98900 41122' }),

            // Images to clear, e.g. ["instagramLogo"]
            removeImages: V.array().items(V.string().enum(IMAGE_FIELDS)).uniqueItems().label('Remove images'),
        }),
    },
};
