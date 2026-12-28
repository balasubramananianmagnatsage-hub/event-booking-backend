const CouponModel = require('@models/Coupon');
const AppError = require('@utils/app-error');
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

class CouponService {
    // ─── List ────────────────────────────────────────────────────────
    async list({ search, status, page, limit } = {}) {
        const filter = {};
        if (status) filter.status = status;
        if (search) {
            const pattern = new RegExp(escapeRegex(search), 'i');
            filter.$or = [{ code: pattern }];
        }

        return CouponModel.paginate(filter, {
            page, limit,
            sort: { createdAt: -1 }
        });
    }

    // ─── Create ──────────────────────────────────────────────────────

    /**
     * @param {object} payload  validated body (CouponValidation.createCoupon)
     * @param {object} options
     * @param {*}      options.adminId  the signed-in admin, saved as createdBy
     * @param {Array}  options.uploads  images from hooks/parse-multipart.hook.js
     */
    async create(payload, { adminId, uploads = [] } = {}) {
        const coupon =await  CouponModel.create({ ...payload});
        return coupon;
    }
    // ─── Get / Update ────────────────────────────────────────────────
    async get(id) {
        return  await CouponModel.findByIdOrFail(id);
    }


    async update(id, payload) {
        const coupon = await CouponModel.findByIdOrFail(id);
        coupon.set(payload);
       return coupon.save();
    }

    async changeStatus(id, status, adminId) {
        const coupon = await CouponModel.findByIdOrFail(id);
        coupon.status = status;
        return coupon.save();
    }
    // ─── Delete ──────────────────────────────────────────────────────
    /** Removes the coupon and its image files for good. */
    async delete(id) {
        const coupon = await CouponModel.findByIdOrFail(id);
        await coupon.deleteOne();
    }
}
module.exports = new CouponService();
