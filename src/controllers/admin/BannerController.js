const BannerService = require('@services/BannerService');
const { success } = require('@utils/api-response');

const listBanners = async (request, reply) => {
  const data = await BannerService.list(request.query);
  return success(reply, { message: 'Banners fetched successfully', data });
};


// Accepts JSON or form-data; request.uploads holds the image files (hooks/parse-multipart.hook.js)
const createBanner = async (request, reply) => {
  const banner = await BannerService.create(request.body, { adminId: request.admin._id, uploads: request.uploads });
  return success(reply, { statusCode: 201, message: 'Banner created successfully', data: { banner } });
};

const getBanner = async (request, reply) => {
  const banner = await BannerService.get(request.params.id);
  return success(reply, { message: 'Banner fetched successfully', data: { banner } });
};



const updateBanner = async (request, reply) => {
  const banner = await BannerService.update(request.params.id, request.body, { uploads: request.uploads });
  return success(reply, { message: 'Banner updated successfully', data: { banner } });
};

const changeStatus = async (request, reply) => {
  const banner = await BannerService.changeStatus(request.params.id, request.body.status, request.admin._id);
  return success(reply, { message: `Banner is now ${banner.status}`, data: { banner } });
};

const deleteBanner = async (request, reply) => {
  await BannerService.delete(request.params.id);
  return success(reply, { message: 'Banner deleted successfully' });
};

module.exports = { listBanners, createBanner, getBanner, updateBanner, changeStatus, deleteBanner };
