require('./alias'); // @models, @services... (see jsconfig.json)
const Fastify = require('fastify');
const env = require('./config/environment');
const { transformKeyword } = require('./providers/ajvProvider');

const logger = env.isProduction
    ? true
    : {
        transport: {
            target: 'pino-pretty',
            options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
        },
    };

// Builds the Fastify app without starting it, so tests can use app.inject()
const buildApp = (options = {}) => {
    const app = Fastify({
        logger,
        ajv: {
            customOptions: {
                allErrors: true, // report every invalid field, not just the first
                verbose: true, // gives errors their schema, for custom `errorMessage`
                // errorMessage holds our messages (read by utils/validation-error.js);
                // transform trims / lowercases strings (providers/ajvProvider.js)
                keywords: ['errorMessage', transformKeyword],
                $data: true, // lets confirmPassword compare against password
                strict: false, // builder schemas carry keywords Ajv doesn't know (label text, etc.)
            },
        },
        ...options,
    });

    app.register(require('@fastify/cors'), { origin: env.corsOrigin });
    app.register(require('./plugins/response-format.plugin'));
    app.register(require('./plugins/error-handler.plugin'));
    app.register(require('./plugins/jwt.plugin'));
    app.register(require('./plugins/rate-limit.plugin'));
    app.register(require('./plugins/multipart.plugin')); // file uploads
    app.register(require('./plugins/static.plugin')); // serves /uploads/*

    app.register(require('./routes'));

    return app;
};

module.exports = buildApp;
