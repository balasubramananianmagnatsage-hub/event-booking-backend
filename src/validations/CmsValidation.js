// src/validations/CmsValidation.js
// Route schemas for the admin CMS page APIs (/api/v1/admin/_oa/cms-pages).

const V = require('@providers/ajvProvider');
const { CMS_PAGE_STATUS } = require('@constants/index');
const { SLUG_PATTERN } = require('@utils/slug');

const OBJECT_ID = '^[a-fA-F0-9]{24}$';
const STATUSES = Object.values(CMS_PAGE_STATUS);

const cmsPageParams = V.schema({
    id: V.string().pattern(OBJECT_ID).label('CMS Page ID').message({ pattern: 'CMS Page ID is not valid' }).required(),
});

const statusField = () => V.string().transform(['trim', 'toLowerCase']).enum(STATUSES).label('Status');

// Fields shared by create and update
const cmsPageFields = () => ({
    title: V.string().trim().min(2).max(150).label('Title'),
    slug: V.string().trim().lowercase().max(160).label('Slug'),
    content: V.string().trim().min(2).max(1000).label('Content'),
});
module.exports = {
    /** GET /cms-pages?search=&status=&page=1&limit=20 */
    listCmsPages: {
        querystring: V.schema({
            search: V.string().trim().max(100).label('Search'),
            status: statusField(),
            page: V.integer().min(1).label('Page'),
            limit: V.integer().min(1).max(100).label('Limit'),
        }),
    },

    /** POST /cms-pages */
    createCmsPage: {
        body: V.schema({
            ...cmsPageFields(),
        }),
    },

    /** GET · DELETE /cms-pages/:id */
    cmsPageId: { params: cmsPageParams },

    /** PUT /cms-pages/:id: send only the fields to change */
    updateCmsPage: {
        params: cmsPageParams,
        body: V.schema(cmsPageFields()),
    },

};
