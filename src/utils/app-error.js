// An expected error with an HTTP status. The error handler sends it as
// { success: false, statusCode, message, requestId, timestamp, error: { code, details } },
// where `details` is the optional `errors` array (e.g. [{ field, message }]).
class AppError extends Error {
    constructor(statusCode, message, code, errors) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.code = code;
        this.errors = errors;
    }

    static badRequest(message, code = 'BAD_REQUEST') {
        return new AppError(400, message, code);
    }

    static unauthorized(message = 'Unauthorized', code = 'UNAUTHORIZED') {
        return new AppError(401, message, code);
    }

    static forbidden(message = 'Forbidden', code = 'FORBIDDEN') {
        return new AppError(403, message, code);
    }

    static notFound(message = 'Not found', code = 'NOT_FOUND') {
        return new AppError(404, message, code);
    }

    static conflict(message, code = 'CONFLICT') {
        return new AppError(409, message, code);
    }

    static tooManyRequests(message, code = 'TOO_MANY_REQUESTS') {
        return new AppError(429, message, code);
    }
}

module.exports = AppError;
