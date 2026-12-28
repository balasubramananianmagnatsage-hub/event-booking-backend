const EventModel = require('@models/Event');
// Register the models that list() populates, so populate works however this file is loaded
require('@models/Venue');
require('@models/Category');
const OrganizerModel = require('@models/Organizer');
const AppError = require('@utils/app-error');
const StorageService = require('@services/integrations/StorageService');
const { EVENT_STATUS } = require('@constants/index');

const IMAGE_FOLDER = 'events';
const MAX_IMAGES = 10; // per event

// Escapes text for use inside a RegExp, so a search for "a+b" finds "a+b"
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const slugTaken = (slug) =>
    new AppError(409, `The slug "${slug}" is already used by another event`, 'EVENT_SLUG_TAKEN', [
        { field: 'slug', message: `The slug "${slug}" is already used by another event` },
    ]);

const tooManyImages = (count) =>
    new AppError(400, `An event can have at most ${MAX_IMAGES} images (this would make ${count})`, 'TOO_MANY_IMAGES', [
        { field: 'images', message: `An event can have at most ${MAX_IMAGES} images` },
    ]);

// Saves the new images, then saves the event. Files are written only after the
// event passes validation, and removed again if the save fails.
const saveWithImages = async (event, uploads) => {
    await event.validate();

    const files = await StorageService.writeImages(uploads, IMAGE_FOLDER);
    const names = files.map((file) => file.name);
    event.images.push(...names);

    try {
        return await event.save();
    } catch (err) {
        await StorageService.deleteMany(IMAGE_FOLDER, names);
        throw err;
    }
};

class EventService {
    // ─── List ────────────────────────────────────────────────────────

    /** Admin list: newest first, with optional search (title or slug) and status filter. */
    async list({ search, status, page, limit } = {}) {
        const filter = {};
        if (status) filter.status = status;
        if (search) {
            const pattern = new RegExp(escapeRegex(search), 'i');
            filter.$or = [{ title: pattern }, { slug: pattern }];
        }

        return EventModel.paginate(filter, {
            page, limit,
            populate: [
                { path: 'venueId', select: 'name city' },
                { path: 'categoryId', select: 'name' },
            ],
            sort: { createdAt: -1 }
        });
    }

    // ─── Create ──────────────────────────────────────────────────────

    /**
     * @param {object} payload  validated body (EventValidation.createEvent)
     * @param {object} options
     * @param {*}      options.adminId  the signed-in admin, saved as createdBy
     * @param {Array}  options.uploads  images from hooks/parse-multipart.hook.js
     */
    async create(payload, { adminId, uploads = [] } = {}) {
        if (uploads.length > MAX_IMAGES) throw tooManyImages(uploads.length);

        let { slug } = payload;
        if (slug) {
            if (await EventModel.exists({ slug })) throw slugTaken(slug);
        } else {
            slug = await EventModel.uniqueSlugFor(payload.title);
        }

        const event = new EventModel({ ...payload, slug, images: [], createdBy: adminId });
        return saveWithImages(event, uploads);
    }

    // ─── Get / Update ────────────────────────────────────────────────

    async get(id) {
        return EventModel.findByIdOrFail(id);
    }

    async populate() {
        return EventModel.find()
            .select('_id title')
            .sort({ title: 1 })
            .lean()
            .exec();
    }

    /**
     * Changes only the fields sent. The slug stays the same when the title changes, so links keep working.
     * New uploads are added to the event's images; names in payload.removeImages are removed and their files deleted.
     */
    async update(id, payload, { uploads = [] } = {}) {
        const event = await EventModel.findByIdOrFail(id);
        const { removeImages = [], ...fields } = payload;

        if (fields.slug && (await EventModel.exists({ slug: fields.slug, _id: { $ne: event._id } }))) {
            throw slugTaken(fields.slug);
        }

        const unknown = removeImages.filter((name) => !event.images.includes(name));
        if (unknown.length > 0) {
            throw new AppError(400, `This event has no image named "${unknown[0]}"`, 'IMAGE_NOT_FOUND', [
                { field: 'removeImages', message: `This event has no image named "${unknown[0]}"` },
            ]);
        }

        const kept = event.images.filter((name) => !removeImages.includes(name));
        if (kept.length + uploads.length > MAX_IMAGES) throw tooManyImages(kept.length + uploads.length);

        event.set(fields);
        event.images = kept;
        await saveWithImages(event, uploads);

        // Only delete old files once the event no longer points at them
        await StorageService.deleteMany(IMAGE_FOLDER, removeImages);
        return event;
    }

    async changeStatus(id, status, adminId) {
        const event = await EventModel.findByIdOrFail(id);
        if (status === EVENT_STATUS.PUBLISHED) {
            await this.checkOrganizerCanPublish(event);
            event.publish(adminId);
        } else if (status === EVENT_STATUS.CANCELLED) event.cancel();
        else event.status = status;
        return event.save();
    }

    /**
     * An event with an organiser can be published only once that organiser is
     * verified and active. A draft can still use an unverified organiser.
     */
    async checkOrganizerCanPublish(event) {
        if (!event.organizerId) return;
        const organizer = await OrganizerModel.findById(event.organizerId);
        if (!organizer || !organizer.canPublishEvents) {
            throw new AppError(
                409,
                'This event cannot be published until its organiser is verified and active',
                'ORGANIZER_NOT_VERIFIED'
            );
        }
    }

    // ─── Delete ──────────────────────────────────────────────────────

    /** Removes the event and its image files for good. */
    async delete(id) {
        // TODO: once bookings exist, refuse (409) while the event has bookings
        const event = await EventModel.findByIdOrFail(id);
        await event.deleteOne();
        await StorageService.deleteMany(IMAGE_FOLDER, event.images);
    }
}

module.exports = new EventService();
