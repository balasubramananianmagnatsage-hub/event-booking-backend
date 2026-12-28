const CouponService = require('@services/CouponService');
const { success } = require('@utils/api-response');

const listCoupons = async (request, reply) => {
  const data = await CouponService.list(request.query);
  return success(reply, { message: 'Coupons fetched successfully', data });
};

// Accepts JSON or form-data; request.uploads holds the image files (hooks/parse-multipart.hook.js)
const createCoupon = async (request, reply) => {
  const coupon = await CouponService.create(request.body, { adminId: request.admin._id, uploads: request.uploads });
  return success(reply, { statusCode: 201, message: 'Coupon created successfully', data: { coupon } });
};

const getCoupon = async (request, reply) => {
  const coupon = await CouponService.get(request.params.id);
  return success(reply, { message: 'Coupon fetched successfully', data: { coupon } });
};

const updateCoupon = async (request, reply) => {
  const coupon = await CouponService.update(request.params.id, request.body, { uploads: request.uploads });
  return success(reply, { message: 'Coupon updated successfully', data: { coupon } });
};

const changeStatus = async (request, reply) => {
  const coupon = await CouponService.changeStatus(request.params.id, request.body.status, request.admin._id);
  return success(reply, { message: `Coupon is now ${coupon.status}`, data: { coupon } });
};

const deleteCoupon = async (request, reply) => {
  await CouponService.delete(request.params.id);
  return success(reply, { message: 'Coupon deleted successfully' });
};

module.exports = { listCoupons, createCoupon, getCoupon, updateCoupon, changeStatus, deleteCoupon };
