const path = require('path');

// Allowed image types. A file must match on all three: its declared MIME type,
// its extension, and its first bytes (so a renamed .exe or .html is rejected).
const IMAGE_TYPES = {
    'image/jpeg': {
        extensions: ['.jpg', '.jpeg'],
        saveAs: '.jpg',
        matches: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
    },
    'image/png': {
        extensions: ['.png'],
        saveAs: '.png',
        matches: (buf) => buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    },
    'image/webp': {
        extensions: ['.webp'],
        saveAs: '.webp',
        matches: (buf) => buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP',
    },
};

const ALLOWED_LABEL = 'JPEG, PNG or WebP';

/**
 * Checks an uploaded image. Returns { ok: true, extension } with the extension to
 * save it under, or { ok: false, message } saying why it was rejected.
 */
const validateImage = ({ filename, mimetype, buffer }) => {
    const type = IMAGE_TYPES[mimetype];
    const extension = path.extname(filename || '').toLowerCase();

    if (!type || !type.extensions.includes(extension)) {
        return { ok: false, message: `"${filename}" is not an allowed image. Use ${ALLOWED_LABEL}.` };
    }
    if (!type.matches(buffer)) {
        return { ok: false, message: `"${filename}" is not a valid ${ALLOWED_LABEL} image.` };
    }
    return { ok: true, extension: type.saveAs };
};

// Documents (organiser certificates, PAN card): a PDF, or a photo/scan as JPEG or PNG
const DOCUMENT_TYPES = {
    'application/pdf': {
        extensions: ['.pdf'],
        saveAs: '.pdf',
        matches: (buf) => buf.length >= 5 && buf.toString('ascii', 0, 5) === '%PDF-',
    },
    'image/jpeg': IMAGE_TYPES['image/jpeg'],
    'image/png': IMAGE_TYPES['image/png'],
};

const DOCUMENT_LABEL = 'PDF, JPEG or PNG';

/** Like validateImage, for documents. Returns { ok, extension, mimetype } or { ok: false, message }. */
const validateDocument = ({ filename, mimetype, buffer }) => {
    const type = DOCUMENT_TYPES[mimetype];
    const extension = path.extname(filename || '').toLowerCase();

    if (!type || !type.extensions.includes(extension)) {
        return { ok: false, message: `"${filename}" is not an allowed document. Use ${DOCUMENT_LABEL}.` };
    }
    if (!type.matches(buffer)) {
        return { ok: false, message: `"${filename}" is not a valid ${DOCUMENT_LABEL} file.` };
    }
    return { ok: true, extension: type.saveAs, mimetype };
};

module.exports = { validateImage, validateDocument, IMAGE_TYPES, DOCUMENT_TYPES };
