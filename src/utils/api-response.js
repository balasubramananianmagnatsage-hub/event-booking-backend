// Sends a success response. plugins/response-format.plugin.js wraps `data` into
// { success, statusCode, message, requestId, timestamp, data }.
const success = (reply, { statusCode = 200, message, data } = {}) => {
    if (message) reply.responseMessage = message;
    return reply.code(statusCode).send(data ?? undefined);
};

module.exports = { success };
