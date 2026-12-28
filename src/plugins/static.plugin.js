const fp = require('fastify-plugin');
const storage = require('../config/storage');

// Serves uploaded files: uploads/events/a.jpg → GET /uploads/events/a.jpg
module.exports = fp(async (fastify) => {
    await fastify.register(require('@fastify/static'), {
        root: storage.uploadDir,
        prefix: storage.publicPrefix,
        index: false, // never list folder contents
        list: false,
        dotfiles: 'deny', // hides .gitkeep and similar
        setHeaders: (reply) => {
            // Browsers must trust the Content-Type, not guess it from the content
            reply.header('X-Content-Type-Options', 'nosniff');
        },
    });
});
