const path = require('path');
require('./environment'); // loads .env

const ROOT = path.resolve(__dirname, '..', '..');
const MB = 1024 * 1024;

// Local file uploads: saved under uploadDir/<folder>/<file>, served at /uploads/<folder>/<file>
module.exports = {
    uploadDir: path.resolve(ROOT, process.env.UPLOAD_DIR || 'uploads'),
    publicPrefix: '/uploads/',
    maxFileSize: (Number(process.env.UPLOAD_MAX_FILE_SIZE_MB) || 5) * MB,
    maxFiles: Number(process.env.UPLOAD_MAX_FILES) || 10,
    // The only folders files can be uploaded to
    folders: ['events', 'categories', 'users', 'organizers', 'settings', 'banners'],

    // Private files (organiser PAN cards, GST certificates…): saved under
    // privateDir/<folder>/<file>, OUTSIDE uploadDir, so they are never served
    // publicly. Admins download them through an authenticated API.
    privateDir: path.resolve(ROOT, process.env.PRIVATE_UPLOAD_DIR || 'storage/private'),
    privateFolders: ['organizer-documents'],
};
