const CmsService = require('@services/CmsService');
const { success } = require('@utils/api-response');

const listCmsPages = async (request, reply) => {
  const data = await CmsService.list(request.query);
  return success(reply, { message: 'CMS pages fetched successfully', data });
};


// Accepts JSON or form-data; request.uploads holds the image files (hooks/parse-multipart.hook.js)
const createCmsPage = async (request, reply) => {
  const cmsPage = await CmsService.create(request.body, { adminId: request.admin._id, uploads: request.uploads });
  return success(reply, { statusCode: 201, message: 'CMS page created successfully', data: { cmsPage } });
};

const getCmsPage = async (request, reply) => {
  const cmsPage = await CmsService.get(request.params.id);
  return success(reply, { message: 'CMS page fetched successfully', data: { cmsPage } });
};

const updateCmsPage = async (request, reply) => {
  const cmsPage = await CmsService.update(request.params.id, request.body, { uploads: request.uploads });
  return success(reply, { message: 'CMS page updated successfully', data: { cmsPage } });
};

const changeStatus = async (request, reply) => {
  const cmsPage = await CmsService.changeStatus(request.params.id, request.body.status, request.admin._id);
  return success(reply, { message: `CMS page is now ${cmsPage.status}`, data: { cmsPage } });
};

const deleteCmsPage = async (request, reply) => {
  await CmsService.delete(request.params.id);
  return success(reply, { message: 'CMS page deleted successfully' });
};

module.exports = { listCmsPages, createCmsPage, getCmsPage, updateCmsPage, changeStatus, deleteCmsPage };
