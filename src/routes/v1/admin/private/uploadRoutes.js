const UploadController = require('@controllers/admin/UploadController');
const UploadValidation = require('@validations/UploadValidation');

// Mounted at /api/v1/admin/_oa/uploads (admin token checked in admin/private/index.js).
// Upload images first, then put the returned `name`s into the record, e.g. an event's `images`.
module.exports = async (fastify) => {
    fastify.post('/:folder', { schema: UploadValidation.uploadImages }, UploadController.uploadImages);
    fastify.delete('/:folder/:fileName', { schema: UploadValidation.deleteImage }, UploadController.deleteImage);
};
