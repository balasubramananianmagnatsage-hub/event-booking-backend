const mongoose = require('mongoose');
const { BaseModel, createSchema, createModel } = require('./base');
const { EVENT_STATUS, VENUE_STATUS } = require('../constants');

// Digits with optional spaces or dashes, e.g. "+91 20 6677 1200"
const PHONE_PATTERN = /^\+?[0-9][0-9 -]{5,18}[0-9]$/;

// A place where offline events are held (collection `venues`). Event.venueId points here.
const venueSchema = createSchema(
    {
        name: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 }, // e.g. Phoenix Marketcity

        // ---- Address ----
        address: { type: String, required: true, trim: true, maxlength: 200 },
        city: { type: String, required: true, trim: true, maxlength: 100, index: true }, // main filter on the listing page
        state: { type: String, trim: true, maxlength: 100, default: null },
        postalCode: { type: String, required: true, trim: true, maxlength: 12 },
        country: { type: String, required: true, trim: true, maxlength: 100, default: 'India' },

        // ---- Map position (optional; send both or neither) ----
        latitude: { type: Number, min: -90, max: 90, default: null },
        longitude: { type: Number, min: -180, max: 180, default: null },
        // GeoJSON copy of latitude/longitude for "events near me": MongoDB's 2dsphere
        // index needs a point, not two numbers. Filled in automatically; not sent in responses.
        location: {
            type: { type: String, enum: ['Point'] },
            coordinates: { type: [Number], default: undefined }, // [longitude, latitude]
        },
        // Upper bound for any event held here
        capacity: { type: Number, required: true, min: 1 },
        // Venue contact number shown to the admin team
        contactPhone: { type: String, trim: true, default: null, match: [PHONE_PATTERN, 'Contact must be a phone number, e.g. +91 20 6677 1200'] },
        // Cannot be deactivated while it has upcoming events (see hasUpcomingEvents)
         status: { type: String, required: true, enum: Object.values(VENUE_STATUS), default: VENUE_STATUS.ACTIVE, index: true },

        createdBy: { type: 'ObjectId', ref: 'Admin', required: true },
        // createdAt / updatedAt are added by createSchema (timestamps)
    },
    { hidden: ['location'] }
);

venueSchema.index({ name: 'text' }); // search by venue name
venueSchema.index({ location: '2dsphere' }); // near-me queries; venues without a position are skipped
venueSchema.index({ status: 1, city: 1 }); // website: active venues in a city

venueSchema.pre('validate', function syncLocation() {
    const hasLat = this.latitude !== null && this.latitude !== undefined;
    const hasLng = this.longitude !== null && this.longitude !== undefined;

    if (hasLat !== hasLng) {
        this.invalidate(hasLat ? 'longitude' : 'latitude', 'Send both latitude and longitude, or neither');
        return;
    }
    this.location = hasLat ? { type: 'Point', coordinates: [this.longitude, this.latitude] } : undefined;
});

class VenueModel extends BaseModel {
    // Active venues in a city, case-insensitive ("pune" finds "Pune")
    static findActiveInCity(city) {
        return this.find({ status: VENUE_STATUS.ACTIVE, city })
            .collation({ locale: 'en', strength: 2 })
            .sort({ name: 1 });
    }

    // Active venues within `km` of a point, nearest first
    static findNear({ latitude, longitude, km = 25 }) {
        return this.find({
            status: VENUE_STATUS.ACTIVE,
            location: {
                $nearSphere: {
                    $geometry: { type: 'Point', coordinates: [longitude, latitude] },
                    $maxDistance: km * 1000,
                },
            },
        });
    }

    // True if a published, draft or unpublished event at this venue has not ended yet.
    // The service checks this before deactivating or deleting a venue.
    static async hasUpcomingEvents(venueId) {
        const Event = mongoose.model('Event');
        const found = await Event.exists({
            venueId,
            endsAt: { $gt: new Date() },
            status: { $in: [EVENT_STATUS.DRAFT, EVENT_STATUS.PUBLISHED, EVENT_STATUS.UNPUBLISHED] },
        });
        return Boolean(found);
    }

    get isActive() {
        return this.status === VENUE_STATUS.ACTIVE;
    }

    get hasLocation() {
        return this.latitude !== null && this.longitude !== null;
    }

    // One-line address for cards and tickets
    get fullAddress() {
        return [this.address, this.city, this.state, this.postalCode, this.country]
            .filter(Boolean)
            .join(', ');
    }
}

module.exports = createModel('Venue', venueSchema, VenueModel);
