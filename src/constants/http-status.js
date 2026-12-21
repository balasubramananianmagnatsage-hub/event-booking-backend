/**
 * Default status messages map.
 * Used as the response `message` when a controller or error does not set its own.
 */
const STATUS_MESSAGES = Object.freeze({
    200: 'OK',
    201: 'Created',
    202: 'Accepted',
    204: 'No Content',
    206: 'Partial Content',
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    405: 'Method Not Allowed',
    409: 'Conflict',
    415: 'Unsupported Media Type',
    422: 'Unprocessable Entity',
    429: 'Too Many Requests',
    500: 'Internal Server Error',
    501: 'Not Implemented',
    502: 'Bad Gateway',
    503: 'Service Unavailable',
    504: 'Gateway Timeout',
});

const defaultStatusMessage = (code) => STATUS_MESSAGES[code] || 'Unknown';

module.exports = { STATUS_MESSAGES, defaultStatusMessage };
