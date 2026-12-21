const fp = require('fastify-plugin');
const env = require('../config/environment');
const { defaultStatusMessage } = require('../constants/http-status');

/**
 * Wraps every JSON response in one envelope:
 *
 *   success: { success: true,  statusCode, message, requestId, timestamp, data? }
 *   error:   { success: false, statusCode, message, requestId, timestamp, error? }
 *
 * - `message` comes from reply.responseMessage (set by utils/api-response or the
 *   error handler), else defaultStatusMessage(status) from constants/http-status.js.
 * - `data` is left out when the handler sent nothing (e.g. logout).
 * - Non-JSON payloads (files, streams, HTML) pass through untouched, and so does
 *   any route with `config: { rawResponse: true }` (e.g. a JWKS or webhook endpoint).
 */

const parsePayload = (payload) => {
    if (payload === undefined || payload === null || payload === '') return null;
    if (typeof payload !== 'string') return payload;
    try {
        return JSON.parse(payload);
    } catch {
        return payload;
    }
};

const isJsonOrEmpty = (reply, payload) => {
    if (payload === undefined || payload === null || payload === '') return true;
    if (typeof payload !== 'string') return false; // Buffer or stream
    return String(reply.getHeader('content-type') || '').startsWith('application/json');
};

module.exports = fp(async (fastify) => {
    fastify.decorateReply('responseMessage', null);

    fastify.addHook('onSend', async (request, reply, payload) => {
        const status = reply.statusCode;

        // 204 and 304 must not have a body
        if (status === 204 || status === 304) return payload;
        if (reply.routeOptions?.config?.rawResponse) return payload;
        if (!isJsonOrEmpty(reply, payload)) return payload;

        try {
            const isSuccess = status >= 200 && status < 300;
            const parsed = parsePayload(payload);

            const body = {
                success: isSuccess,
                statusCode: status,
                message: reply.responseMessage || defaultStatusMessage(status),
                requestId: request.id,
                timestamp: new Date().toISOString(),
            };

            if (isSuccess && parsed !== null) body.data = parsed;
            if (!isSuccess && parsed !== null && Object.keys(parsed).length > 0) body.error = parsed;

            reply.header('content-type', 'application/json; charset=utf-8');
            return JSON.stringify(body);
        } catch (err) {
            request.log.error(err, 'Response formatting failed');
            reply.code(500).header('content-type', 'application/json; charset=utf-8');
            return JSON.stringify({
                success: false,
                statusCode: 500,
                message: 'Internal response formatting error',
                requestId: request.id,
                timestamp: new Date().toISOString(),
                ...(env.isProduction ? {} : { error: { code: 'RESPONSE_FORMAT_ERROR', detail: err.message } }),
            });
        }
    });
});
