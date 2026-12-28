const path = require('path');
const { BaseModel, createSchema, createModel } = require('./base');
const storage = require('../config/storage');
const { slugify } = require('../utils/slug');
const { BANNER_STATUS } = require('../constants');
const IMAGE_FOLDER = 'banners'; // public: uploads/banners
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg']; // banners are JPEG only

// A banner image shown on the website (e.g. the home page slider).
const bannerSchema = createSchema(
    {
        title: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
        // URL-friendly name, made from the title when not given ("Rock Night 2027" → rock-night-2027)
        slug: { type: String, trim: true, lowercase: true, maxlength: 160 },
        // File name in uploads/banners, e.g. 1766650000-ab12cd34.jpg
        images: {
            type: String,
            required: [true, 'Banner image is required'],
            validate: {
                validator: (name) => ALLOWED_EXTENSIONS.includes(path.extname(name).toLowerCase()),
                message: 'Banner image must be a JPG or JPEG file',
            },
        },
        status: { type: String, enum: Object.values(BANNER_STATUS), default: BANNER_STATUS.ACTIVE },
        // createdAt / updatedAt are added by createSchema (timestamps)
    },
    { jsonVirtuals: ['imageUrl'] }
);

bannerSchema.index({ slug: 1 }, { unique: true });

bannerSchema.pre('validate', function setSlug() {
    if (!this.slug && this.title) this.slug = slugify(this.title) || 'banner';
    else if (this.isModified('slug')) this.slug = slugify(this.slug);
});

class BannerModel extends BaseModel {
    /** A slug no other banner uses: "summer-sale", then "summer-sale-2", ... */
    static async uniqueSlugFor(text, excludeId = null) {
        const base = slugify(text) || 'banner';
        let slug = base;
        for (let n = 2; ; n++) {
            const filter = { slug };
            if (excludeId) filter._id = { $ne: excludeId };
            if (!(await this.exists(filter))) return slug;
            slug = `${base}-${n}`;
        }
    }

    /** Public URL of the image, e.g. /uploads/banners/1766650000-ab12cd34.jpg (added to API responses) */
    get imageUrl() {
        return this.images ? `${storage.publicPrefix}${IMAGE_FOLDER}/${this.images}` : null;
    }
}

const Banner = createModel('Banner', bannerSchema, BannerModel);

// For the service: where banner images are saved, and which types are allowed
Banner.IMAGE_FOLDER = IMAGE_FOLDER;
Banner.ALLOWED_EXTENSIONS = ALLOWED_EXTENSIONS;

module.exports = Banner;
