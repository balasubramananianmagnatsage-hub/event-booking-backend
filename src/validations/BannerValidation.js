// src/validations/BannerValidation.js
// Route schemas for the admin banner APIs (/api/v1/admin/_oa/banners).
// Create and update accept JSON or form-data; with form-data, images are sent as
// files in the `images` field (read by hooks/parse-multipart.hook.js, not validated here).

const V = require('@providers/ajvProvider');
const { BANNER_STATUS } = require('@constants/index');
const { SLUG_PATTERN } = require('@utils/slug');

const OBJECT_ID = '^[a-fA-F0-9]{24}$';
const FILE_NAME = '^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$';
const STATUSES = Object.values(BANNER_STATUS);

const bannerParams = V.schema({
    id: V.string().pattern(OBJECT_ID).label('Banner ID').message({ pattern: 'Banner ID is not valid' }).required(),
});

const statusField = () => V.string().transform(['trim', 'toLowerCase']).enum(STATUSES).label('Status');


// Fields shared by create and update. The image is a file in the `images`
// form-data field: it is read by the multipart hook and checked in BannerService.
const bannerFields = () => ({
    title: V.string().trim().min(3).max(200).label('Banner Title'),
});

module.exports = {
    /** GET /banners?search=&status=&page=1&limit=20 */
    listBanners: {
        querystring: V.schema({
            search: V.string().trim().max(100).label('Search'),
            status: statusField(),
            page: V.integer().min(1).label('Page'),
            limit: V.integer().min(1).max(100).label('Limit'),
        }),
    },

    /** POST /banners (JSON, or form-data with image files in `images`) */
    createBanner: {
        body: V.schema({
            ...bannerFields(),
            title: bannerFields().title.required(),
       
        }),
    },

    /** GET · DELETE /banners/:id */
    bannerId: { params: bannerParams },

    /**
     * PUT /banners/:id: send only the fields to change.
     * A new file in `images` replaces the current banner image.
     */
    updateBanner: {
        params: bannerParams,
        body: V.schema({
            ...bannerFields(),
        }),
    },

    /** PUT /banners/:id/status */
    changeStatus: {
        params: bannerParams,
        body: V.schema({
            status: statusField().required(),
        }),
    },
};
