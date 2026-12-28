const CouponController = require('@controllers/admin/CouponController');
const CouponValidation = require('@validations/CouponValidation');
const authorize = require('@hooks/authorize-permission.hook');
const { PERMISSIONS } = require('@constants/permissions');

// Mounted at /api/v1/admin/_oa/coupons (admin token checked in admin/private/index.js).
// Paths here are relative to that prefix: '/' is /coupons, '/:id' is /coupons/:id.
module.exports = async (fastify) => {
    const can = (permission) => ({ onRequest: [authorize(permission)] });

    fastify.get('/', { ...can(PERMISSIONS.COUPON_VIEW), schema: CouponValidation.listCoupons }, CouponController.listCoupons);
    fastify.post('/', { ...can(PERMISSIONS.COUPON_CREATE), schema: CouponValidation.createCoupon }, CouponController.createCoupon);
    fastify.get('/:id', { ...can(PERMISSIONS.COUPON_VIEW), schema: CouponValidation.couponId }, CouponController.getCoupon);
    fastify.put('/:id', { ...can(PERMISSIONS.COUPON_UPDATE), schema: CouponValidation.updateCoupon }, CouponController.updateCoupon);
    fastify.put('/status/:id', { ...can(PERMISSIONS.COUPON_UPDATE), schema: CouponValidation.changeStatus }, CouponController.changeStatus);
    fastify.delete('/:id', { ...can(PERMISSIONS.COUPON_DELETE), schema: CouponValidation.couponId }, CouponController.deleteCoupon);
};
