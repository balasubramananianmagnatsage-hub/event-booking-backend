// src/validations/OrganizerOnboardingValidation.js
// Route schemas for the organiser's onboarding page (/api/v1/_o/organizer-onboarding/:token).
// The organiser can only fill in their profile: name, email and commission are set by the admin.

const V = require('@providers/ajvProvider');
const { ORGANIZER_DOCUMENT_TYPE } = require('@constants/index');

const OBJECT_ID = '^[a-fA-F0-9]{24}$';
const TOKEN = '^[A-Za-z0-9_-]{20,100}$'; // the token from the invite link
const PHONE = '^\\+?[0-9][0-9 -]{5,18}[0-9]$';
const GSTIN = '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$';
const PAN = '^[A-Z]{5}[0-9]{4}[A-Z]$';
const WEBSITE = '^https?://\\S+$';

const tokenField = () => V.string().pattern(TOKEN).label('Link').message({ pattern: 'This link is not valid' });
const tokenParams = V.schema({ token: tokenField().required() });

module.exports = {
    /** GET /organizer-onboarding/:token, POST /organizer-onboarding/:token/submit, PUT …/logo */
    token: { params: tokenParams },

    /** PUT /organizer-onboarding/:token ("Save and continue" / save as you type): only the fields sent */
    updateProfile: {
        params: tokenParams,
        body: V.schema({
            contactPerson: V.string().trim().min(2).max(120).label('Contact person'),
            phone: V.string().trim().pattern(PHONE).label('Phone').message({ pattern: 'Phone must be a phone number, e.g. +91 98900 41122' }),
            gstin: V.string().trim().uppercase().pattern(GSTIN).label('GSTIN').message({ pattern: 'GSTIN is not valid, e.g. 27AAGCS8821M1ZT' }),
            pan: V.string().trim().uppercase().pattern(PAN).label('PAN').message({ pattern: 'PAN is not valid, e.g. AAGCS8821M' }),
            city: V.string().trim().min(2).max(100).label('City'),
            website: V.string().trim().max(300).pattern(WEBSITE).label('Website').message({ pattern: 'Website must start with http:// or https://' }),
            about: V.string().trim().max(2000).label('About'),
        }),
    },

    /** POST /organizer-onboarding/:token/documents (form-data: type + file) */
    uploadDocument: {
        params: tokenParams,
        body: V.schema({
            type: V.string().trim().lowercase().enum(Object.values(ORGANIZER_DOCUMENT_TYPE)).label('Document type').required(),
        }),
    },

    /** DELETE /organizer-onboarding/:token/documents/:documentId */
    documentParams: {
        params: V.schema({
            token: tokenField().required(),
            documentId: V.string().pattern(OBJECT_ID).label('Document ID').message({ pattern: 'Document ID is not valid' }).required(),
        }),
    },
};
