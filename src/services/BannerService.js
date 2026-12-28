const BannerModel = require('@models/Banner');
const AppError = require('@utils/app-error');
const StorageService = require('@services/integrations/StorageService');

const IMAGE_FOLDER = BannerModel.IMAGE_FOLDER; // 'banners' → uploads/banners

// Escapes text for use inside a RegExp, so a search for "a+b" finds "a+b"
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const slugTaken = (slug) =>
    new AppError(409, `The slug "${slug}" is already used by another banner`, 'BANNER_SLUG_TAKEN', [
        { field: 'slug', message: `The slug "${slug}" is already used by another banner` },
    ]);

// Checks the upload: at most one file, and it must be a JPEG.
// Returns the upload, or null when none was sent and it is not required.
const checkUpload = (uploads, { required }) => {
    if (uploads.length === 0) {
        if (!required) return null;
        throw new AppError(422, 'Banner image is required', 'VALIDATION_ERROR', [
            { field: 'images', message: 'Banner image is required' },
        ]);
    }
    if (uploads.length > 1) {
        throw new AppError(400, 'Send only one banner image', 'TOO_MANY_IMAGES', [
            { field: 'images', message: 'Send only one banner image' },
        ]);
    }
    // StorageService saves every JPEG with the .jpg extension
    if (uploads[0].extension !== '.jpg') {
        throw new AppError(400, 'Banner image must be a JPG or JPEG file', 'INVALID_FILE_TYPE', [
            { field: 'images', message: 'Banner image must be a JPG or JPEG file' },
        ]);
    }
    return uploads[0];
};

// Writes the file, sets it on the banner, then saves. Deletes the file again if the save fails.
const saveWithImage = async (banner, upload) => {
    if (!upload) return banner.save();

    const [file] = await StorageService.writeImages([upload], IMAGE_FOLDER);
    banner.images = file.name;

    try {
        return await banner.save();
    } catch (err) {
        await StorageService.deleteMany(IMAGE_FOLDER, [file.name]);
        throw err;
    }
};

class BannerService {
    // ─── List ────────────────────────────────────────────────────────

    /** Admin list: newest first, with optional search (title or slug) and status filter. */
    async list({ search, status, page, limit } = {}) {
        const filter = {};
        if (status) filter.status = status;
        if (search) {
            const pattern = new RegExp(escapeRegex(search), 'i');
            filter.$or = [{ title: pattern }, { slug: pattern }];
        }

        return BannerModel.paginate(filter, { page, limit, sort: { createdAt: -1 } });
    }

    // ─── Create ──────────────────────────────────────────────────────

    /**
     * @param {object} payload  validated body (BannerValidation.createBanner)
     * @param {object} options
     * @param {*}      options.adminId  the signed-in admin, saved as createdBy
     * @param {Array}  options.uploads  files from hooks/parse-multipart.hook.js (exactly one JPEG)
     */
    async create(payload, { adminId, uploads = [] } = {}) {
        const upload = checkUpload(uploads, { required: true });

        let { slug } = payload;
        if (slug) {
            if (await BannerModel.exists({ slug })) throw slugTaken(slug);
        } else {
            slug = await BannerModel.uniqueSlugFor(payload.title);
        }

        const banner = new BannerModel({ ...payload, slug, createdBy: adminId });
        return saveWithImage(banner, upload);
    }

    // ─── Get / Update ────────────────────────────────────────────────

    async get(id) {
        return BannerModel.findByIdOrFail(id);
    }

    /**
     * Changes only the fields sent. The slug stays the same when the title changes, so links keep working.
     * A new upload replaces the current image; the old file is deleted after the save.
     */
    async update(id, payload, { uploads = [] } = {}) {
        const banner = await BannerModel.findByIdOrFail(id);
        const upload = checkUpload(uploads, { required: false });

        if (payload.slug && (await BannerModel.exists({ slug: payload.slug, _id: { $ne: banner._id } }))) {
            throw slugTaken(payload.slug);
        }

        const oldImage = banner.images;
        banner.set(payload);
        await saveWithImage(banner, upload);

        // Delete the old file only once the banner points at the new one
        if (upload && oldImage) await StorageService.deleteMany(IMAGE_FOLDER, [oldImage]);
        return banner;
    }

    async changeStatus(id, status) {
        const banner = await BannerModel.findByIdOrFail(id);
        banner.status = status;
        return banner.save();
    }

    // ─── Delete ──────────────────────────────────────────────────────

    /** Removes the banner and its image file for good. */
    async delete(id) {
        const banner = await BannerModel.findByIdOrFail(id);
        await banner.deleteOne();
        if (banner.images) await StorageService.deleteMany(IMAGE_FOLDER, [banner.images]);
    }
}

module.exports = new BannerService();
