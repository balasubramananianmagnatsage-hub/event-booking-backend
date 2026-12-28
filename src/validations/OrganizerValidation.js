// src/validations/OrganizerValidation.js
// Route schemas for the admin organiser APIs (/api/v1/admin/_oa/organizers).
// Fields not listed in a schema are removed from the body before it reaches the service.

const V = require('@providers/ajvProvider');
const { VERIFICATION_STATUS, PAYOUT_SCHEDULE, PAYOUT_ACCOUNT_STATUS } = require('@constants/index');

const OBJECT_ID = '^[a-fA-F0-9]{24}$';
const PHONE = '^\\+?[0-9][0-9 -]{5,18}[0-9]$'; // "+91 98900 41122"
const GSTIN = '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'; // 27AAGCS8821M1ZT
const PAN = '^[A-Z]{5}[0-9]{4}[A-Z]$'; // AAGCS8821M
const WEBSITE = '^https?://\\S+$';

const idField = (label) => V.string().trim().pattern(OBJECT_ID).label(label).message({ pattern: `${label} is not valid` });

const organizerParams = V.schema({ id: idField('Organiser ID').required() });

// Fields the admin can set (create, update)
const organizerFields = () => ({
    name: V.string().trim().min(2).max(120).label('Organiser name'),
    email: V.email().trim().lowercase().max(254).label('Contact email'),
    phone: V.string().trim().pattern(PHONE).label('Phone').message({ pattern: 'Phone must be a phone number, e.g. +91 98900 41122' }),
    contactPerson: V.string().trim().min(2).max(120).label('Contact person'),
    gstin: V.string().trim().uppercase().pattern(GSTIN).label('GSTIN').message({ pattern: 'GSTIN is not valid, e.g. 27AAGCS8821M1ZT' }),
    pan: V.string().trim().uppercase().pattern(PAN).label('PAN').message({ pattern: 'PAN is not valid, e.g. AAGCS8821M' }),
    city: V.string().trim().min(2).max(100).label('City'),
    website: V.string().trim().max(300).pattern(WEBSITE).label('Website').message({ pattern: 'Website must start with http:// or https://' }),
    about: V.string().trim().max(2000).label('About'),
    commissionRate: V.number().min(0).max(100).label('Commission'), // percent: 10 = 10%
    payoutSchedule: V.string().trim().lowercase().enum(Object.values(PAYOUT_SCHEDULE)).label('Payout schedule'),
});

module.exports = {
    /** GET /organizers?search=&verificationStatus=&status=&page=1&limit=20 */
    listOrganizers: {
        querystring: V.schema({
            search: V.string().trim().max(100).label('Search'),
            verificationStatus: V.string().trim().lowercase().enum(Object.values(VERIFICATION_STATUS)).label('Verification status'),
            status: V.string().trim().lowercase().enum(['active', 'inactive']).label('Status'),
            page: V.integer().min(1).label('Page'),
            limit: V.integer().min(1).max(100).label('Limit'),
        }),
    },

    /** POST /organizers ("Create organiser": the admin types the details) */
    createOrganizer: {
        body: V.schema({
            ...organizerFields(),
            name: organizerFields().name.required(),
            email: organizerFields().email.required(),
            phone: organizerFields().phone.required(),
            // "Mark as verified now — super admins only"
            markVerified: V.boolean().label('Mark as verified'),
        }),
    },

    /** POST /organizers/invite ("Invite an organiser") */
    inviteOrganizer: {
        body: V.schema({
            name: organizerFields().name.required(),
            email: organizerFields().email.required(),
            commissionRate: organizerFields().commissionRate,
        }),
    },

    /** GET · DELETE /organizers/:id, POST /organizers/:id/resend-invite */
    organizerId: { params: organizerParams },

    /** PUT /organizers/:id ("Save changes"): send only the fields to change */
    updateOrganizer: {
        params: organizerParams,
        body: V.schema({
            ...organizerFields(),
            // Settlement reference, once the organiser has linked an account at Razorpay
            razorpayAccountId: V.string().trim().max(100).label('Razorpay account ID'),
            payoutAccountStatus: V.string().trim().lowercase().enum(Object.values(PAYOUT_ACCOUNT_STATUS)).label('Payout account status'),
        }),
    },

    /** GET /organizers/:id/documents/:documentId */
    documentFile: {
        params: V.schema({
            id: idField('Organiser ID').required(),
            documentId: idField('Document ID').required(),
        }),
    },

    /** POST /organizers/:id/verify ("Verify organiser") */
    verifyOrganizer: {
        params: organizerParams,
        body: V.schema({
            commissionRate: organizerFields().commissionRate,
            payoutSchedule: organizerFields().payoutSchedule,
        }),
    },

    /** POST /organizers/:id/request-changes ("Ask for changes") */
    requestChanges: {
        params: organizerParams,
        body: V.schema({
            note: V.string().trim().min(5).max(2000).label('Note').required(),
        }),
    },

    /** POST /organizers/:id/reject ("Reject") */
    rejectOrganizer: {
        params: organizerParams,
        body: V.schema({
            reason: V.string().trim().min(5).max(2000).label('Reason').required(),
        }),
    },

    /** PATCH /organizers/:id/status ("Deactivate" / "Restore") */
    changeStatus: {
        params: organizerParams,
        body: V.schema({
            status: V.string().trim().lowercase().enum(['active', 'inactive']).label('Status').required(),
        }),
    },
};
