const fp = require('fastify-plugin');
const env = require('../config/environment');
const AppError = require('../utils/app-error');
const { formatValidationErrors } = require('../utils/validation-error');

// Sends { code, details? } as the error body and sets the message; the response
// format plugin turns that into { success: false, statusCode, message, ..., error }.
//
// Public vs private: what an error says depends on the environment.
//  - Expected errors (AppError, validation, 4xx) show their message everywhere.
//  - Unexpected errors (5xx) show only "Internal server error" in production;
//    in development and test they also include the real message and stack.

const sendError = (reply, statusCode, message, code, details) => {
    reply.responseMessage = message;
    return reply.code(statusCode).send({ code, ...(details ? { details } : {}) });
};

module.exports = fp(async (fastify) => {
    fastify.setErrorHandler((error, request, reply) => {
        if (error instanceof AppError) {
            return sendError(reply, error.statusCode, error.message, error.code, error.errors);
        }

        // Request failed its route schema
        if (error.validation) {
            const details = formatValidationErrors(error.validation);
            return sendError(reply, 422, 'Validation failed', 'VALIDATION_ERROR', details);
        }

        // Mongoose schema validation, e.g. from BaseModel.updateByIdOrFail
        if (error.name === 'ValidationError' && error.errors) {
            const details = Object.values(error.errors).map((e) => ({ field: e.path, message: e.message }));
            return sendError(reply, 422, 'Validation failed', 'VALIDATION_ERROR', details);
        }

        // A value of the wrong type for its field, e.g. "abc" as an ObjectId
        if (error.name === 'CastError') {
            return sendError(reply, 400, `Invalid ${error.path}`, 'INVALID_VALUE');
        }

        // Unique index violation that slipped past an explicit check
        if (error.code === 11000) {
            const field = Object.keys(error.keyValue || {})[0];
            return sendError(reply, 409, field ? `${field} already exists` : 'Duplicate value', 'DUPLICATE');
        }

        // Too many requests from this IP (config/rate-limit.js)
        if (error.statusCode === 429) {
            return sendError(reply, 429, error.message, 'RATE_LIMITED');
        }

        // Fastify and plugin errors such as malformed JSON (400)
        if (error.statusCode && error.statusCode < 500) {
            return sendError(reply, error.statusCode, error.message, error.code || 'REQUEST_ERROR');
        }

        request.log.error(error);
        const debug = env.isProduction ? undefined : { message: error.message, stack: error.stack };
        return sendError(reply, 500, 'Internal server error', 'INTERNAL_ERROR', debug);
    });

    fastify.setNotFoundHandler((request, reply) =>
        sendError(reply, 404, `Route ${request.method} ${request.url} not found`, 'ROUTE_NOT_FOUND')
    );
});
