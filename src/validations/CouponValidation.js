// src/validations/CouponValidation.js
// Route schemas for the admin coupon APIs (/api/v1/admin/_oa/coupons).

const V = require('@providers/ajvProvider');
const { COUPON_STATUS } = require('@constants/index');
const { SLUG_PATTERN } = require('@utils/slug');

const OBJECT_ID = '^[a-fA-F0-9]{24}$';
const STATUSES = Object.values(COUPON_STATUS);

const couponParams = V.schema({
    id: V.string().pattern(OBJECT_ID).label('Coupon ID').message({ pattern: 'Coupon ID is not valid' }).required(),
});

const statusField = () => V.string().transform(['trim', 'toLowerCase']).enum(STATUSES).label('Status');

// Fields shared by create and update
const couponFields = () => ({
    code: V.string().trim().min(2).max(100).label('Coupon Code'),
    // Optional: made from the name when not sent ("Music & Concerts" → music-and-concerts)
    discountType: V.string().trim().lowercase().label('Discount Type')
        .message({ pattern: 'Discount Type may contain only lowercase letters, numbers and dashes, e.g. percentage' }),
    validFrom: V.string().trim().max(1000).label('Valid From'),
       discountValue: V.integer().min(1).label('Discount Value'),
    validUntil: V.string().trim().max(1000).label('Valid Until'),
});

module.exports = {
    /** GET /coupons?search=&status=&page=1&limit=20 */
    listCoupons: {
        querystring: V.schema({
            search: V.string().trim().max(100).label('Search'),
            status: statusField(),
            page: V.integer().min(1).label('Page'),
            limit: V.integer().min(1).max(100).label('Limit'),
        }),
    },

    /** POST /coupons */
    createCoupon: {
        body: V.schema({
            ...couponFields(),
            code: couponFields().code.required(),
            discountType: couponFields().discountType.required(),
            validFrom: couponFields().validFrom.required(),
            validUntil: couponFields().validUntil.required(),
            discountValue: couponFields().discountValue.required(),
        }),
    },

    /** GET · DELETE /coupons/:id */
    couponId: { params: couponParams },

    /** PUT /coupons/:id: send only the fields to change */
    updateCoupon: {
        params: couponParams,
        body: V.schema(couponFields()),
    },

    /** PATCH /coupons/:id/status */
    changeStatus: {
        params: couponParams,
        body: V.schema({
            status: statusField().required(),
        }),
    },
};
