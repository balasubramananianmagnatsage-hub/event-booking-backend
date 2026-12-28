const CmsModel = require('@models/CmsPage');
const AppError = require('@utils/app-error');
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

class CmsService {
    // ─── List ────────────────────────────────────────────────────────
    async list({ search, status, page, limit } = {}) {
        const filter = {};
        if (status) filter.status = status;
        if (search) {
            const pattern = new RegExp(escapeRegex(search), 'i');
            filter.$or = [{ title: pattern }];
        }

        return CmsModel.paginate(filter, {
            page, limit,
            sort: { createdAt: -1 }
        });
    }

    // ─── Create ──────────────────────────────────────────────────────

    /**
     * @param {object} payload  validated body (CmsValidation.createCmsPage)
     * @param {object} options
     * @param {*}      options.adminId  the signed-in admin, saved as createdBy
     * @param {Array}  options.uploads  images from hooks/parse-multipart.hook.js
     */
    async create(payload, { adminId, uploads = [] } = {}) {
        const cmsPage =await  CmsModel.create({ ...payload});
        return cmsPage;
    }
    // ─── Get / Update ────────────────────────────────────────────────
    async get(id) {
        return  await CmsModel.findByIdOrFail(id);
    }


    async update(id, payload) {
        const cmsPage = await CmsModel.findByIdOrFail(id);
        cmsPage.set(payload);
       return cmsPage.save();
    }

    async changeStatus(id, status, adminId) {
        const cmsPage = await CmsModel.findByIdOrFail(id);
        cmsPage.status = status;
        return cmsPage.save();
    }
    // ─── Delete ──────────────────────────────────────────────────────
    async delete(id) {
        const cmsPage = await CmsModel.findByIdOrFail(id);
        await cmsPage.deleteOne();
    }
}
module.exports = new CmsService();
