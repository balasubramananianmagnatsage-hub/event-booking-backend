const AppError = require('../utils/app-error');
const StorageService = require('../services/integrations/StorageService');

const addField = (body, name, value) => {
    if (!(name in body)) body[name] = value;
    else body[name] = [].concat(body[name], value); // a repeated field becomes a list
};

/**
 * preValidation hook for routes that accept form-data with image files, e.g.
 *   fastify.post('/', { preValidation: parseMultipart({ fileField: 'images' }), schema }, handler)
 *
 * - Text fields go into request.body, so the route's schema validates them as usual.
 * - Files in `fileField` are checked (real JPEG/PNG/WebP, size limit) and kept in memory
 *   as request.uploads. Nothing is saved: the service saves them once the data is valid.
 * - A JSON request passes through untouched, with request.uploads = [].
 * - `read` checks each file: images by default; pass
 *   (part) => StorageService.readDocument(part) to accept PDF/JPEG/PNG documents.
 */
const parseMultipart = ({ fileField = 'images', maxFiles, read = (part) => StorageService.readImage(part) } = {}) => async (request) => {
    request.uploads = [];
    if (!request.isMultipart()) return;

    // fileField may be one name or a list, e.g. ['logo', 'instagramLogo']
    const fileFields = [].concat(fileField);
    const fieldList = fileFields.map((name) => `"${name}"`).join(' or ');

    const body = {};
    const options = maxFiles ? { limits: { files: maxFiles } } : undefined;

    for await (const part of request.parts(options)) {
        if (part.type !== 'file') {
            addField(body, part.fieldname, part.value);
            continue;
        }
        if (!fileFields.includes(part.fieldname)) {
            throw new AppError(400, `Files must be sent in the ${fieldList} field`, 'UNEXPECTED_FILE_FIELD', [
                { field: part.fieldname, message: `Files must be sent in the ${fieldList} field` },
            ]);
        }
        // A form row with no file chosen: skip it
        if (!part.filename) {
            await part.toBuffer();
            continue;
        }
        // `field` says which form field the file came from
        request.uploads.push({ ...(await read(part)), field: part.fieldname });
    }

    request.body = body;
};

module.exports = parseMultipart;
