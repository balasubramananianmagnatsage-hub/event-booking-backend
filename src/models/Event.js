const { BaseModel, createSchema, createModel } = require('./base');
const { EVENT_STATUS, EVENT_TYPE, CANCELLATION_POLICY_TIER } = require('../constants');
const { slugify, SLUG_PATTERN } = require('../utils/slug');
const storage = require('../config/storage');

const isOnline = (doc) => doc.eventType === EVENT_TYPE.ONLINE;

// An event customers can book tickets for (requirements §3.4, collection `events`).
const eventSchema = createSchema({
    // ---- Basics ----
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 200 },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 220, match: new RegExp(SLUG_PATTERN) },
    description: { type: String, required: true, trim: true, maxlength: 20000 },

    // ---- Relations ----
    categoryId: { type: 'ObjectId', ref: 'Category', required: true, index: true },
    organizerId: { type: 'ObjectId', ref: 'Organizer', index: true },
    // Required for offline events; online events have no venue
    venueId: {
        type: 'ObjectId',
        ref: 'Venue',
        default: null,
        index: true,
        required: [function () { return !isOnline(this); }, 'A venue is required for an offline event'],
    },

    // ---- Type ----
    eventType: { type: String, required: true, enum: Object.values(EVENT_TYPE), default: EVENT_TYPE.OFFLINE },

    // ---- Media ----
    // Stored image file names (e.g. "rock-night-1718000000.jpg"), not full URLs
    images: { type: [{ type: String, trim: true }], default: [] },

    // ---- Schedule ----
    startsAt: { type: Date, required: true, index: true },
    endsAt: { type: Date, required: true, index: true },
    registrationOpensAt: { type: Date, required: true },
    registrationClosesAt: { type: Date, required: true },

    // ---- Capacity and rules ----
    maxCapacity: { type: Number, required: true, min: 1 },
    status: { type: String, required: true, enum: Object.values(EVENT_STATUS), default: EVENT_STATUS.DRAFT, index: true },


    // ---- Publishing and cancellation ----
    publishedAt: { type: Date, default: null },
    publishedBy: { type: 'ObjectId', ref: 'Admin', default: null },
    cancelledAt: { type: Date, default: null },

    createdBy: { type: 'ObjectId', ref: 'Admin', required: true },
    // createdAt / updatedAt are added by createSchema (timestamps)
}, { jsonVirtuals: ['imageUrls'] });

eventSchema.index({ slug: 1 }, { unique: true });
eventSchema.index({ title: 'text' }); // search by event name
eventSchema.index({ status: 1, startsAt: 1 }); // website: published events by date

eventSchema.pre('validate', function prepare() {
    if (!this.slug && this.title) this.slug = slugify(this.title);
    else if (this.isModified('slug')) this.slug = slugify(this.slug);

    // An online event has no venue
    if (isOnline(this)) this.venueId = null;

    // Dates must be in order: registration opens < closes <= event ends, and start < end
    if (this.startsAt && this.endsAt && this.endsAt <= this.startsAt) {
        this.invalidate('endsAt', 'The event must end after it starts');
    }
    if (this.registrationOpensAt && this.registrationClosesAt && this.registrationClosesAt <= this.registrationOpensAt) {
        this.invalidate('registrationClosesAt', 'Registration must close after it opens');
    }
    if (this.registrationClosesAt && this.endsAt && this.registrationClosesAt > this.endsAt) {
        this.invalidate('registrationClosesAt', 'Registration must close before the event ends');
    }
});

class EventModel extends BaseModel {
    static findBySlug(slug, { publishedOnly = false } = {}) {
        const filter = { slug: String(slug).toLowerCase() };
        if (publishedOnly) filter.status = EVENT_STATUS.PUBLISHED;
        return this.findOne(filter);
    }

    // A slug that is not used yet: "rock-night", then "rock-night-2"...
    static async uniqueSlugFor(text, excludeId = null) {
        const base = slugify(text) || 'event';
        let slug = base;
        for (let n = 2; ; n++) {
            const filter = { slug };
            if (excludeId) filter._id = { $ne: excludeId };
            if (!(await this.exists(filter))) return slug;
            slug = `${base}-${n}`;
        }
    }

    // Counts a page view without loading the event
    static incrementViews(id) {
        return this.updateOne({ _id: id }, { $inc: { viewCount: 1 } }, { timestamps: false });
    }

    get isOnline() {
        return isOnline(this);
    }

    // Public URL paths of the images, e.g. /uploads/events/1718000000-ab12.jpg (added to API responses)
    get imageUrls() {
        return (this.images || []).map((name) => `${storage.publicPrefix}events/${name}`);
    }

    get isPublished() {
        return this.status === EVENT_STATUS.PUBLISHED;
    }

    // Customers can book now: published and inside the registration window
    get isRegistrationOpen() {
        const now = new Date();
        return this.isPublished && this.registrationOpensAt <= now && now < this.registrationClosesAt;
    }

    get hasEnded() {
        return this.endsAt <= new Date();
    }

    publish(adminId) {
        this.status = EVENT_STATUS.PUBLISHED;
        this.publishedAt = this.publishedAt || new Date();
        this.publishedBy = adminId;
        return this;
    }

    unpublish() {
        this.status = EVENT_STATUS.UNPUBLISHED;
        return this;
    }

    cancel(reason) {
        this.status = EVENT_STATUS.CANCELLED;
        this.cancelledAt = new Date();
        this.cancellationReason = reason;
        return this;
    }
}

module.exports = createModel('Event', eventSchema, EventModel);
