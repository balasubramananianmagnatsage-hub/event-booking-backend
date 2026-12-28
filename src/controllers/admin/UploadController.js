const StorageService = require('@services/integrations/StorageService');
const AppError = require('@utils/app-error');
const { success } = require('@utils/api-response');

const uploadImages = async (request, reply) => {
    if (!request.isMultipart()) {
        throw AppError.badRequest('Send the images as multipart/form-data', 'NOT_MULTIPART');
    }
    const files = await StorageService.saveImages(request.files(), request.params.folder);
    const message = files.length === 1 ? 'Image uploaded successfully' : `${files.length} images uploaded successfully`;
    return success(reply, { statusCode: 201, message, data: { files } });
};

const deleteImage = async (request, reply) => {
    const { folder, fileName } = request.params;
    const deleted = await StorageService.delete(folder, fileName);
    if (!deleted) throw AppError.notFound('File not found', 'FILE_NOT_FOUND');
    return success(reply, { message: 'Image deleted successfully' });
};

module.exports = { uploadImages, deleteImage };
