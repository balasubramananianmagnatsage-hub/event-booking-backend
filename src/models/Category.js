const { BaseModel, createSchema, createModel } = require('./base');
const { CATEGORY_STATUS } = require('../constants');
const { slugify, SLUG_PATTERN } = require('../utils/slug');

// An event category, e.g. "Music & Concerts". Event.categoryId points here.
// Fields from the requirements (§3.3): name, slug, description, image, status, sort order.
const categorySchema = createSchema(
    {
        name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
        // URL part for /categories/:slug; made from the name when not given
        slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 120, match: new RegExp(SLUG_PATTERN) },
        description: { type: String, trim: true, maxlength: 1000, default: '' },
        // URL of the uploaded category image
        image: { type: String, trim: true, default: null },
        status: { type: String, enum: Object.values(CATEGORY_STATUS), default: CATEGORY_STATUS.ACTIVE, index: true },
        // Display order on the website: lower first
        sortOrder: { type: Number, default: 0, min: 0 },
        createdAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now },
    },
    {
        jsonVirtuals: ['isActive'],
    }
);

// Name and slug are unique. Names compare case-insensitively ("music" = "Music").
categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
categorySchema.index({ status: 1, sortOrder: 1, name: 1 }); // website listing

categorySchema.pre('validate', function setSlug() {
    if (!this.slug && this.name) this.slug = slugify(this.name);
    else if (this.isModified('slug')) this.slug = slugify(this.slug);
});

class CategoryModel extends BaseModel {
    static findBySlug(slug, { activeOnly = false } = {}) {
        const filter = { slug: String(slug).toLowerCase() };
        if (activeOnly) filter.status = CATEGORY_STATUS.ACTIVE;
        return this.findOne(filter);
    }

    // Categories shown on the website, in display order
    static listActive() {
        return this.find({ status: CATEGORY_STATUS.ACTIVE }).sort({ sortOrder: 1, name: 1 });
    }

    // excludeId: the category being edited, so it doesn't clash with itself
    static async isNameTaken(name, excludeId = null) {
        const filter = { name: String(name).trim() };
        if (excludeId) filter._id = { $ne: excludeId };
        const found = await this.findOne(filter).collation({ locale: 'en', strength: 2 }).select('_id').lean();
        return Boolean(found);
    }

    static async isSlugTaken(slug, excludeId = null) {
        const filter = { slug: slugify(slug) };
        if (excludeId) filter._id = { $ne: excludeId };
        return Boolean(await this.exists(filter));
    }

    // A slug that is not used yet: "music", then "music-2", "music-3"...
    static async uniqueSlugFor(text, excludeId = null) {
        const base = slugify(text) || 'category';
        let slug = base;
        for (let n = 2; await this.isSlugTaken(slug, excludeId); n++) slug = `${base}-${n}`;
        return slug;
    }

    get isActive() {
        return this.status === CATEGORY_STATUS.ACTIVE;
    }
}

module.exports = createModel('Category', categorySchema, CategoryModel);
