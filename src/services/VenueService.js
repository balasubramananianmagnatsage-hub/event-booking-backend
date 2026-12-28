const VenueModel = require('@models/Venue');
const EventModel = require('@models/Event');
const AppError = require('@utils/app-error');
const { VENUE_STATUS } = require('@constants/index');

// Escapes text for use inside a RegExp, so a search for "a+b" finds "a+b"
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const nameTaken = (name, city) =>
    new AppError(409, `A venue named "${name}" already exists in ${city}`, 'VENUE_NAME_TAKEN', [
        { field: 'name', message: `A venue named "${name}" already exists in ${city}` },
    ]);

const hasUpcomingEvents = (action) =>
    new AppError(409, `This venue has upcoming events, so it cannot be ${action}`, 'VENUE_HAS_UPCOMING_EVENTS');

class VenueService {
    // Same name in the same city (ignoring case) counts as a duplicate
    async isNameTaken(name, city, excludeId = null) {
        const filter = { name: name.trim(), city: city.trim() };
        if (excludeId) filter._id = { $ne: excludeId };
        const found = await VenueModel.findOne(filter).collation({ locale: 'en', strength: 2 }).select('_id').lean();
        return Boolean(found);
    }

    // ─── List ────────────────────────────────────────────────────────

    /**
     * Admin list sorted by name, with optional search, city and status filters.
     * Each venue has `eventCount` for the Events column;
     * pagination.total is the "34 venues" count.
     */
    async list({ search, city, status, page, limit } = {}) {
        const filter = {};
        if (status) filter.status = status;
        if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
        if (search) {
            const pattern = new RegExp(escapeRegex(search), 'i');
            filter.$or = [{ name: pattern }, { city: pattern }, { address: pattern }];
        }

        const result = await VenueModel.paginate(filter, { page, limit, sort: { name: 1 } });
        const counts = await this.eventCounts(result.items.map((venue) => venue._id));

        result.items = result.items.map(({ location, ...venue }) => ({ // eslint-disable-line no-unused-vars
            ...venue,
            eventCount: counts.get(String(venue._id)) || 0,
        }));
        return result;
    }

    /** Number of events at each venue, in one query: Map(venueId → count) */
    async eventCounts(venueIds) {
        if (venueIds.length === 0) return new Map();
        const rows = await EventModel.aggregate([
            { $match: { venueId: { $in: venueIds } } },
            { $group: { _id: '$venueId', count: { $sum: 1 } } },
        ]);
        return new Map(rows.map((row) => [String(row._id), row.count]));
    }

    /** Cities that have venues, A–Z, for the "All cities" dropdown */
    async cities() {
        const cities = await VenueModel.distinct('city');
        return cities.sort((a, b) => a.localeCompare(b));
    }

    // ─── Create ──────────────────────────────────────────────────────

    async create(payload, adminId) {
        if (await this.isNameTaken(payload.name, payload.city)) throw nameTaken(payload.name, payload.city);
        return VenueModel.create({ ...payload, createdBy: adminId });
    }

    // ─── Get / Update ────────────────────────────────────────────────

    async get(id) {
        return VenueModel.findByIdOrFail(id);
    }

    /** Changes only the fields sent. */
    async update(id, payload) {
        const venue = await VenueModel.findByIdOrFail(id);

        const name = payload.name ?? venue.name;
        const city = payload.city ?? venue.city;
        if ((payload.name || payload.city) && (await this.isNameTaken(name, city, id))) throw nameTaken(name, city);

        venue.set(payload);
        return venue.save();
    }

    // ─── Change status ───────────────────────────────────────────────

    /** Activates or deactivates. A venue with upcoming events cannot be deactivated. */
    async changeStatus(id, status) {
        console.log('VenueService.changeStatus', { id, status });
        const validStatuses = Object.values(VENUE_STATUS);
        if (!validStatuses.includes(status)) throw new AppError(400, `Status must be one of ${validStatuses.join(', ')}`, 'INVALID_STATUS');
        const venue = await VenueModel.findByIdOrFail(id);
        if (status === VENUE_STATUS.INACTIVE && venue.isActive && (await VenueModel.hasUpcomingEvents(venue._id))) {
            throw hasUpcomingEvents('deactivated');
        }

        venue.status = status;
        return venue.save();
    }

    // ─── Delete ──────────────────────────────────────────────────────

    /** Removes the venue for good. Refused while it has upcoming events. */
    async delete(id) {
        const venue = await VenueModel.findByIdOrFail(id);
        if (await VenueModel.hasUpcomingEvents(venue._id)) throw hasUpcomingEvents('deleted');
        await venue.deleteOne();
    }
}

module.exports = new VenueService();
