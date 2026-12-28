const OrganizerModel = require('@models/Organizer');
const EventModel = require('@models/Event');
const AppError = require('@utils/app-error');
const env = require('@config/environment');
const StorageService = require('@services/integrations/StorageService');
const EmailService = require('@services/integrations/EmailService');
const { VERIFICATION_STATUS } = require('@constants/index');

const { LOGO_FOLDER, DOCUMENT_FOLDER } = OrganizerModel;

// Escapes text for use inside a RegExp, so a search for "a+b" finds "a+b"
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const emailTaken = (email) =>
    new AppError(409, `An organiser with the email ${email} already exists`, 'ORGANIZER_EMAIL_TAKEN', [
        { field: 'email', message: `An organiser with the email ${email} already exists` },
    ]);

// A verification step that does not fit the organiser's current status
const wrongStatus = (organizer, action) =>
    new AppError(409, `Cannot ${action} an organiser whose status is "${organizer.verificationStatus}"`, 'INVALID_VERIFICATION_STATUS');

/** The onboarding page link the organiser gets by email */
const onboardingUrl = (token) => `${env.frontendUrl}/organizer/onboard?token=${encodeURIComponent(token)}`;

// In development the link is also returned in the response, so the flow can be
// tested in Postman without an inbox. Never in production.
const withDevLink = (organizer, token) =>
    env.isProduction ? { organizer } : { organizer, inviteUrl: onboardingUrl(token), inviteToken: token };

class OrganizerService {
    // ─── List ────────────────────────────────────────────────────────

    /**
     * Admin Organisers table, newest first.
     *   search:             name or email
     *   verificationStatus: invited | pending | changes_requested | verified | rejected
     *   status:             active | inactive
     * Each row has `eventCount` (EVENTS column) and `logoUrl`.
     */
    async list({ search, verificationStatus, status, page, limit } = {}) {
        const filter = {};
        if (verificationStatus) filter.verificationStatus = verificationStatus;
        if (status) filter.isActive = status === 'active';
        if (search) {
            const pattern = new RegExp(escapeRegex(search), 'i');
            filter.$or = [{ name: pattern }, { email: pattern }];
        }

        const result = await OrganizerModel.paginate(filter, {
            page,
            limit,
            sort: { createdAt: -1 },
            select: '-documents', // the table doesn't need them
        });
        const counts = await this.eventCounts(result.items.map((organizer) => organizer._id));

        result.items = result.items.map((organizer) => ({
            ...organizer,
            logoUrl: organizer.logo ? StorageService.url(LOGO_FOLDER, organizer.logo) : null,
            eventCount: counts.get(String(organizer._id)) || 0,
        }));
        return result;
    }

    /** Number of events per organiser, in one query: Map(organizerId → count) */
    async eventCounts(organizerIds) {
        if (organizerIds.length === 0) return new Map();
        const rows = await EventModel.aggregate([
            { $match: { organizerId: { $in: organizerIds } } },
            { $group: { _id: '$organizerId', count: { $sum: 1 } } },
        ]);
        return new Map(rows.map((row) => [String(row._id), row.count]));
    }

    /**
     * The cards above the table. Payouts and commission need bookings and
     * payments, so they are added once those modules exist.
     */
    async summary() {
        const [row] = await OrganizerModel.aggregate([
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    active: { $sum: { $cond: ['$isActive', 1, 0] } },
                    awaitingVerification: { $sum: { $cond: [{ $eq: ['$verificationStatus', VERIFICATION_STATUS.PENDING] }, 1, 0] } },
                    invited: { $sum: { $cond: [{ $in: ['$verificationStatus', [VERIFICATION_STATUS.INVITED, VERIFICATION_STATUS.CHANGES_REQUESTED]] }, 1, 0] } },
                },
            },
        ]);
        const { _id, ...counts } = row || { _id: null, total: 0, active: 0, awaitingVerification: 0, invited: 0 }; // eslint-disable-line no-unused-vars
        return counts;
    }

    // ─── Create / Invite ─────────────────────────────────────────────

    /**
     * "Create organiser": the admin types the details. Status is `pending`
     * (awaiting verification), or `verified` when a super admin ticks markVerified.
     */
    async create({ markVerified = false, ...payload }, admin) {
        if (markVerified && !admin.isSuperAdmin) {
            throw new AppError(403, 'Only a super admin can mark an organiser as verified on create', 'SUPER_ADMIN_ONLY', [
                { field: 'markVerified', message: 'Only a super admin can mark an organiser as verified on create' },
            ]);
        }
        if (await OrganizerModel.isEmailTaken(payload.email)) throw emailTaken(payload.email);

        const organizer = new OrganizerModel({
            ...payload,
            slug: await OrganizerModel.uniqueSlugFor(payload.name),
            verificationStatus: VERIFICATION_STATUS.PENDING,
            createdBy: admin._id,
        });
        if (markVerified) organizer.markVerified(admin._id);
        return organizer.save();
    }

    /**
     * "Invite an organiser": name, email and commission only. The organiser gets a
     * link (one-time, expires in ORGANIZER_INVITE_EXPIRES_IN_DAYS) to fill in the rest.
     */
    async invite(payload, admin) {
        if (await OrganizerModel.isEmailTaken(payload.email)) throw emailTaken(payload.email);

        const organizer = new OrganizerModel({
            ...payload,
            slug: await OrganizerModel.uniqueSlugFor(payload.name),
            verificationStatus: VERIFICATION_STATUS.INVITED,
            invitedAt: new Date(),
            invitedBy: admin._id,
            createdBy: admin._id,
        });
        const token = organizer.issueInviteToken(env.organizer.inviteExpiresInDays);
        await organizer.save();

        await EmailService.sendOrganizerInvite(organizer.email, organizer.name, onboardingUrl(token), organizer.inviteExpiresAt);
        return withDevLink(organizer, token);
    }

    /** Sends a fresh link (the old one stops working). For invited or sent-back organisers. */
    async resendInvite(id, admin) {
        const organizer = await OrganizerModel.findByIdOrFail(id);
        const { INVITED, CHANGES_REQUESTED } = VERIFICATION_STATUS;
        if (![INVITED, CHANGES_REQUESTED].includes(organizer.verificationStatus)) throw wrongStatus(organizer, 'resend the invite to');

        const token = organizer.issueInviteToken(env.organizer.inviteExpiresInDays);
        organizer.invitedAt = new Date();
        organizer.invitedBy = admin._id;
        await organizer.save();

        const url = onboardingUrl(token);
        if (organizer.verificationStatus === CHANGES_REQUESTED) {
            await EmailService.sendOrganizerChangesRequested(organizer.email, organizer.name, organizer.reviewNote, url, organizer.inviteExpiresAt);
        } else {
            await EmailService.sendOrganizerInvite(organizer.email, organizer.name, url, organizer.inviteExpiresAt);
        }
        return withDevLink(organizer, token);
    }

    // ─── Get / Update ────────────────────────────────────────────────

    /** One organiser with documents and event count (the right-hand panel / review page) */
    async get(id) {
        const organizer = await OrganizerModel.findByIdOrFail(id);
        const counts = await this.eventCounts([organizer._id]);
        return { ...organizer.toJSON(), eventCount: counts.get(String(organizer._id)) || 0 };
    }

    /**
     * "Save changes": only the fields sent. The slug (public URL) stays the same
     * when the name changes, so shared links keep working.
     */
    async update(id, payload) {
        const organizer = await OrganizerModel.findByIdOrFail(id);
        if (payload.email && (await OrganizerModel.isEmailTaken(payload.email, id))) throw emailTaken(payload.email);
        organizer.set(payload);
        return organizer.save();
    }

    /** A private document file, for the "Open" button on the review page */
    async getDocumentFile(id, documentId) {
        const organizer = await OrganizerModel.findByIdOrFail(id);
        const doc = organizer.documents.id(documentId);
        if (!doc) throw AppError.notFound('Document not found', 'DOCUMENT_NOT_FOUND');
        const stream = await StorageService.readPrivate(DOCUMENT_FOLDER, doc.fileName);
        return { doc, stream };
    }

    // ─── Verification ────────────────────────────────────────────────

    /** "Verify organiser". Commission and payout schedule can be changed at the same time. */
    async verify(id, { commissionRate, payoutSchedule } = {}, adminId) {
        const organizer = await OrganizerModel.findByIdOrFail(id);
        if (organizer.verificationStatus !== VERIFICATION_STATUS.PENDING) throw wrongStatus(organizer, 'verify');

        if (commissionRate !== undefined) organizer.commissionRate = commissionRate;
        if (payoutSchedule !== undefined) organizer.payoutSchedule = payoutSchedule;
        organizer.markVerified(adminId);
        await organizer.save();

        await EmailService.sendOrganizerVerified(organizer.email, organizer.name);
        return organizer;
    }

    /** "Ask for changes": emails the note word for word and reopens their link. */
    async requestChanges(id, note, adminId) {
        const organizer = await OrganizerModel.findByIdOrFail(id);
        if (organizer.verificationStatus !== VERIFICATION_STATUS.PENDING) throw wrongStatus(organizer, 'ask for changes from');

        organizer.requestChanges(adminId, note);
        const token = organizer.issueInviteToken(env.organizer.inviteExpiresInDays);
        await organizer.save();

        await EmailService.sendOrganizerChangesRequested(organizer.email, organizer.name, note, onboardingUrl(token), organizer.inviteExpiresAt);
        return withDevLink(organizer, token);
    }

    /** "Reject": final; closes their link for good. */
    async reject(id, reason, adminId) {
        const organizer = await OrganizerModel.findByIdOrFail(id);
        const { INVITED, PENDING, CHANGES_REQUESTED } = VERIFICATION_STATUS;
        if (![INVITED, PENDING, CHANGES_REQUESTED].includes(organizer.verificationStatus)) throw wrongStatus(organizer, 'reject');

        organizer.markRejected(adminId, reason);
        await organizer.save();

        await EmailService.sendOrganizerRejected(organizer.email, organizer.name, reason);
        return organizer;
    }

    // ─── Active / deactivated ────────────────────────────────────────

    /** "Deactivate" / "Restore". status: active | inactive */
    async changeStatus(id, status, adminId) {
        const organizer = await OrganizerModel.findByIdOrFail(id);
        if (status === 'inactive') organizer.deactivate(adminId);
        else organizer.activate();
        return organizer.save();
    }

    // ─── Delete ──────────────────────────────────────────────────────

    /** Removes the organiser and their files for good. Refused while any event uses them. */
    async delete(id) {
        const organizer = await OrganizerModel.findByIdOrFail(id);
        if (await EventModel.exists({ organizerId: organizer._id })) {
            throw new AppError(409, 'This organiser has events, so it cannot be deleted. Deactivate it instead.', 'ORGANIZER_HAS_EVENTS');
        }
        await organizer.deleteOne();
        if (organizer.logo) await StorageService.delete(LOGO_FOLDER, organizer.logo);
        await StorageService.deletePrivateMany(DOCUMENT_FOLDER, organizer.documents.map((doc) => doc.fileName));
    }
}

module.exports = new OrganizerService();
