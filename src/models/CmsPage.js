const { BaseModel, createSchema, createModel } = require('./base');
const { slugify } = require('../utils/slug');
const { CMS_PAGE_STATUS } = require('../constants');

// A content page on the website, e.g. About us, Terms & Conditions, Privacy Policy.
const cmsPageSchema = createSchema(
    {
        title: { type: String, required: true, trim: true, minlength: 2, maxlength: 150 },
        // The page's address, made from the title when not given ("Terms & Conditions" → terms-and-conditions)
        slug: { type: String, trim: true, lowercase: true, maxlength: 160 },
        // The page body (HTML from the admin's rich-text editor)
        content: { type: String, required: true },
        status: {
            type: String,
            enum: Object.values(CMS_PAGE_STATUS),
            default: CMS_PAGE_STATUS.ACTIVE,
            index: true,
        },
        // createdAt / updatedAt are added by createSchema (timestamps)
    },
    { collection: 'cmsPages' }
);

cmsPageSchema.index({ slug: 1 }, { unique: true });

cmsPageSchema.pre('validate', function setSlug() {
    if (!this.slug && this.title) this.slug = slugify(this.title) || 'page';
    else if (this.isModified('slug')) this.slug = slugify(this.slug);
});

class CmsPageModel extends BaseModel {
    /** A slug no other page uses: "about-us", then "about-us-2", ... */
    static async uniqueSlugFor(text, excludeId = null) {
        const base = slugify(text) || 'page';
        let slug = base;
        for (let n = 2; ; n++) {
            const filter = { slug };
            if (excludeId) filter._id = { $ne: excludeId };
            if (!(await this.exists(filter))) return slug;
            slug = `${base}-${n}`;
        }
    }

   
}

module.exports = createModel('CmsPage', cmsPageSchema, CmsPageModel);
