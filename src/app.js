const Fastify = require('fastify');
const env = require('./config/environment');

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
                keywords: ['errorMessage'],
                $data: true, // lets confirmPassword compare against password
            },
        },
        ...options,
    });

    app.register(require('@fastify/cors'), { origin: env.corsOrigin });
    app.register(require('./plugins/response-format.plugin'));
    app.register(require('./plugins/error-handler.plugin'));
    app.register(require('./plugins/jwt.plugin'));
    app.register(require('./plugins/rate-limit.plugin'));

    app.register(require('./routes'));

    return app;
};

module.exports = buildApp;
