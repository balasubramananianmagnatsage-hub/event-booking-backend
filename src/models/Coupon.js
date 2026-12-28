const { BaseModel, createSchema, createModel } = require('./base');
const { COUPON_DISCOUNT_TYPE, COUPON_STATUS } = require('../constants');

const isPercentage = (doc) => doc.discountType === COUPON_DISCOUNT_TYPE.PERCENTAGE;

// A discount code a customer can apply at checkout (requirements §3.13, collection `coupons`).
// All money fields are integer PAISE. discountValue is a percentage (1-100) when
// discountType is `percentage`, and paise when it is `fixed`.
const couponSchema = createSchema({
    // ---- Identity ----
    code: { type: String, required: true, trim: true, uppercase: true, minlength: 4, maxlength: 20 },
    // ---- Discount ----
    discountType: { type: String, required: true, enum: Object.values(COUPON_DISCOUNT_TYPE) },
    discountValue: { type: Number, required: true, min: 1 },

    // ---- Validity window ----
    validFrom: { type: Date, required: true },
    validUntil: { type: Date, required: true, index: true },

    // ---- Lifecycle ----
    status: { type: String, required: true, enum: Object.values(COUPON_STATUS), default: COUPON_STATUS.ACTIVE, index: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
}, { jsonVirtuals: ['isExpired'] });

couponSchema.index({ code: 1 }, { unique: true });
couponSchema.index({ status: 1, validUntil: 1 }); // admin list and the expiry job

couponSchema.pre('validate', function prepare() {
    // The window must make sense
    if (this.validFrom && this.validUntil && this.validUntil <= this.validFrom) {
        this.invalidate('validUntil', 'The coupon must expire after it becomes valid');
    }

    // A percentage is 1-100; a flat amount is paise and has no upper bound
    if (isPercentage(this) && this.discountValue > 100) {
        this.invalidate('discountValue', 'A percentage discount cannot exceed 100');
    }
});

class CouponModel extends BaseModel {
    static findByCode(code) {
        return this.findOne({ code: String(code).trim().toUpperCase() });
    }

    get isPercentage() {
        return isPercentage(this);
    }

    get isExpired() {
        return this.validUntil <= new Date();
    }

    // Active and inside its window. Says nothing about one particular
    // customer or booking - the service checks those.
    get isLive() {
        const now = new Date();
        return this.status === COUPON_STATUS.ACTIVE
            && this.validFrom <= now
            && now < this.validUntil;
    }


    // Discount in PAISE for a given subtotal, also in paise.
    // Never more than the subtotal: a coupon cannot make a booking negative.
    computeDiscount(subtotalPaise) {
        const discount = isPercentage(this)
            ? Math.round((subtotalPaise * this.discountValue) / 100)
            : this.discountValue;

        return Math.min(discount, subtotalPaise);
    }
}

module.exports = createModel('Coupon', couponSchema, CouponModel);