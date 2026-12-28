const fp = require('fastify-plugin');
const storage = require('../config/storage');

// Lets routes read multipart/form-data uploads with request.files() / request.file()
module.exports = fp(async (fastify) => {
    await fastify.register(require('@fastify/multipart'), {
        limits: {
            fileSize: storage.maxFileSize, // bytes per file; over it → 413
            files: storage.maxFiles, // files per request
            fields: 20, // non-file fields per request
            fieldSize: 100 * 1024, // bytes per non-file field
        },
    });

    // Images read by hooks/parse-multipart.hook.js, waiting to be saved
    fastify.decorateRequest('uploads', null);
});
