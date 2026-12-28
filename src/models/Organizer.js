const mongoose = require('mongoose');
const { BaseModel, createSchema, createModel } = require('./base');
const storage = require('../config/storage');
const { slugify } = require('../utils/slug');
const { sha256, randomToken } = require('../utils/crypto');
const {
    VERIFICATION_STATUS,
    PAYOUT_SCHEDULE,
    PAYOUT_ACCOUNT_STATUS,
    ORGANIZER_DOCUMENT_TYPE,
} = require('../constants');

const PHONE_PATTERN = /^\+?[0-9][0-9 -]{5,18}[0-9]$/; // "+91 98900 41122"
// Indian GST number: 2-digit state code, PAN, entity number, "Z", check character
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const WEBSITE_PATTERN = /^https?:\/\/[^\s]+$/i;

const LOGO_FOLDER = 'organizers'; // public: uploads/organizers
const DOCUMENT_FOLDER = 'organizer-documents'; // private: storage/private/organizer-documents

// Statuses in which the organiser's own invite link works
const OPEN_STATUSES = [VERIFICATION_STATUS.INVITED, VERIFICATION_STATUS.CHANGES_REQUESTED];

// One uploaded document. The file is private: admins download it through
// GET /admin/_oa/organizers/:id/documents/:documentId.
const documentSchema = new mongoose.Schema(
    {
        type: { type: String, required: true, enum: Object.values(ORGANIZER_DOCUMENT_TYPE) },
        fileName: { type: String, required: true }, // stored name, e.g. 1766650000-ab12.pdf
        originalName: { type: String, required: true }, // as uploaded, e.g. gst-certificate.pdf
        mimeType: { type: String, required: true },
        size: { type: Number, required: true }, // bytes
        uploadedAt: { type: Date, default: Date.now },
    },
    { _id: true }
);

// A company or person that runs events. Event.organizerId points here.
//
// Two ways in (see the admin Organisers screens):
//   invite:  admin sends name + email + commission → status `invited`, the organiser
//            fills in the rest through a one-time link → `pending`
//   create:  admin types the details → `pending` (or `verified` by a super admin)
// Then an admin verifies, asks for changes (link reopens) or rejects (link closed).
//
// Verification (verificationStatus) and being switched on (isActive) are separate.
const organizerSchema = createSchema(
    {
        // ---- Identity (set by the admin) ----
        name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
        slug: { type: String, trim: true, lowercase: true }, // public page URL; made from the name
        email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },

        // ---- Profile (filled in by the organiser, or by the admin on create) ----
        contactPerson: { type: String, trim: true, maxlength: 120, default: null },
        phone: { type: String, trim: true, default: null, match: [PHONE_PATTERN, 'Phone must be a phone number, e.g. +91 98900 41122'] },
        gstin: { type: String, trim: true, uppercase: true, default: null, match: [GSTIN_PATTERN, 'GSTIN is not valid'] },
        pan: { type: String, trim: true, uppercase: true, default: null, match: [PAN_PATTERN, 'PAN is not valid'] },
        city: { type: String, trim: true, maxlength: 100, default: null },
        website: { type: String, trim: true, maxlength: 300, default: null, match: [WEBSITE_PATTERN, 'Website must start with http:// or https://'] },
        about: { type: String, trim: true, maxlength: 2000, default: null }, // shown on the public organiser page
        logo: { type: String, default: null }, // file name in uploads/organizers
        documents: { type: [documentSchema], default: [] },

        // ---- Commercials (always set by an admin, never by the organiser) ----
        commissionRate: { type: Number, min: 0, max: 100, default: 10 }, // percent of each ticket sale
        payoutSchedule: { type: String, enum: Object.values(PAYOUT_SCHEDULE), default: PAYOUT_SCHEDULE.AFTER_EVENT },

        // ---- Settlement (a reference only: bank details are never stored here) ----
        razorpayAccountId: { type: String, trim: true, default: null },
        payoutAccountStatus: { type: String, enum: Object.values(PAYOUT_ACCOUNT_STATUS), default: PAYOUT_ACCOUNT_STATUS.NOT_LINKED },

        // ---- Verification ----
        verificationStatus: { type: String, enum: Object.values(VERIFICATION_STATUS), default: VERIFICATION_STATUS.PENDING },
        submittedAt: { type: Date, default: null }, // when the organiser last submitted for review
        reviewNote: { type: String, trim: true, maxlength: 2000, default: null }, // "ask for changes" note or rejection reason
        reviewedAt: { type: Date, default: null },
        reviewedBy: { type: 'ObjectId', ref: 'Admin', default: null },
        verifiedAt: { type: Date, default: null },
        verifiedBy: { type: 'ObjectId', ref: 'Admin', default: null },

        // ---- Invite link (only the SHA-256 hash is stored; the link holds the token) ----
        inviteTokenHash: { type: String, default: null, select: false },
        inviteExpiresAt: { type: Date, default: null },
        invitedAt: { type: Date, default: null },
        invitedBy: { type: 'ObjectId', ref: 'Admin', default: null },

        // ---- Lifecycle ----
        isActive: { type: Boolean, default: true },
        deactivatedAt: { type: Date, default: null },
        deactivatedBy: { type: 'ObjectId', ref: 'Admin', default: null },

        createdBy: { type: 'ObjectId', ref: 'Admin', required: true },
        // createdAt / updatedAt are added by createSchema (timestamps)
    },
    { hidden: ['inviteTokenHash'], jsonVirtuals: ['logoUrl'] }
);

organizerSchema.index({ slug: 1 }, { unique: true });
organizerSchema.index({ email: 1 }, { unique: true });
organizerSchema.index({ inviteTokenHash: 1 }, { sparse: true });
organizerSchema.index({ verificationStatus: 1, isActive: 1 }); // admin list filters

organizerSchema.pre('validate', function checkFields() {
    if (!this.slug && this.name) this.slug = slugify(this.name) || 'organizer';

    // A GSTIN contains the PAN (characters 3 to 12)
    if (this.gstin && this.pan && this.gstin.slice(2, 12) !== this.pan) {
        this.invalidate('pan', 'PAN does not match the PAN inside the GSTIN');
    }

    // One document of each type
    const types = this.documents.map((doc) => doc.type);
    if (new Set(types).size !== types.length) {
        this.invalidate('documents', 'Only one document of each type is allowed');
    }
});

class OrganizerModel extends BaseModel {
    static findByEmail(email) {
        return this.findOne({ email: String(email).trim().toLowerCase() });
    }

    // excludeId: the organiser being edited, so it doesn't clash with itself
    static async isEmailTaken(email, excludeId = null) {
        const filter = { email: String(email).trim().toLowerCase() };
        if (excludeId) filter._id = { $ne: excludeId };
        return Boolean(await this.exists(filter));
    }

    static async uniqueSlugFor(text, excludeId = null) {
        const base = slugify(text) || 'organizer';
        let slug = base;
        for (let n = 2; ; n++) {
            const filter = { slug };
            if (excludeId) filter._id = { $ne: excludeId };
            if (!(await this.exists(filter))) return slug;
            slug = `${base}-${n}`;
        }
    }

    /** The organiser whose invite link holds this token, if the link still works; else null. */
    static findByInviteToken(token) {
        if (!token) return null;
        return this.findOne({
            inviteTokenHash: sha256(token),
            inviteExpiresAt: { $gt: new Date() },
            verificationStatus: { $in: OPEN_STATUSES },
        });
    }

    // ---- Computed ----

    get logoUrl() {
        return this.logo ? `${storage.publicPrefix}${LOGO_FOLDER}/${this.logo}` : null;
    }

    get isVerified() {
        return this.verificationStatus === VERIFICATION_STATUS.VERIFIED;
    }

    // Only active, verified organisers can have events published
    get canPublishEvents() {
        return this.isActive && this.isVerified;
    }

    // Fields the organiser must fill in, and documents they must upload, before submitting
    get missingForSubmit() {
        const missing = ['contactPerson', 'phone', 'gstin', 'pan', 'city'].filter((field) => !this[field]);
        for (const type of Object.values(ORGANIZER_DOCUMENT_TYPE)) {
            if (!this.documentOfType(type)) missing.push(`documents.${type}`);
        }
        return missing;
    }

    documentOfType(type) {
        return this.documents.find((doc) => doc.type === type) || null;
    }

    // ---- Invite link ----

    /** Creates a new link token (the old link stops working). Returns the raw token, for the email only. */
    issueInviteToken(days) {
        const token = randomToken(32);
        this.inviteTokenHash = sha256(token);
        this.inviteExpiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
        return token;
    }

    closeInvite() {
        this.inviteTokenHash = null;
        this.inviteExpiresAt = null;
    }

    // ---- Verification steps ----

    markSubmitted() {
        this.verificationStatus = VERIFICATION_STATUS.PENDING;
        this.submittedAt = new Date();
        this.closeInvite(); // the link works once: submitting closes it
        return this;
    }

    markVerified(adminId) {
        this.verificationStatus = VERIFICATION_STATUS.VERIFIED;
        this.verifiedAt = new Date();
        this.verifiedBy = adminId;
        this.reviewedAt = new Date();
        this.reviewedBy = adminId;
        this.reviewNote = null;
        this.closeInvite();
        return this;
    }

    requestChanges(adminId, note) {
        this.verificationStatus = VERIFICATION_STATUS.CHANGES_REQUESTED;
        this.reviewNote = note;
        this.reviewedAt = new Date();
        this.reviewedBy = adminId;
        return this;
    }

    markRejected(adminId, reason) {
        this.verificationStatus = VERIFICATION_STATUS.REJECTED;
        this.reviewNote = reason;
        this.reviewedAt = new Date();
        this.reviewedBy = adminId;
        this.verifiedAt = null;
        this.verifiedBy = null;
        this.closeInvite(); // closed for good
        return this;
    }

    // ---- Active / deactivated ----

    deactivate(adminId) {
        this.isActive = false;
        this.deactivatedAt = new Date();
        this.deactivatedBy = adminId;
        return this;
    }

    activate() {
        this.isActive = true;
        this.deactivatedAt = null;
        this.deactivatedBy = null;
        return this;
    }

    /** What the organiser sees on their onboarding page: no commission, no admin fields. */
    toOnboardingJSON() {
        return {
            name: this.name,
            email: this.email,
            contactPerson: this.contactPerson,
            phone: this.phone,
            gstin: this.gstin,
            pan: this.pan,
            city: this.city,
            website: this.website,
            about: this.about,
            logoUrl: this.logoUrl,
            documents: this.documents.map((doc) => ({
                _id: doc._id,
                type: doc.type,
                originalName: doc.originalName,
                size: doc.size,
                uploadedAt: doc.uploadedAt,
            })),
            verificationStatus: this.verificationStatus,
            // The admin's note when the profile was sent back for changes
            reviewNote: this.verificationStatus === VERIFICATION_STATUS.CHANGES_REQUESTED ? this.reviewNote : null,
            linkExpiresAt: this.inviteExpiresAt,
            missingForSubmit: this.missingForSubmit,
        };
    }
}

const Organizer = createModel('Organizer', organizerSchema, OrganizerModel);

// Where the files live, for the services
Organizer.LOGO_FOLDER = LOGO_FOLDER;
Organizer.DOCUMENT_FOLDER = DOCUMENT_FOLDER;

module.exports = Organizer;
