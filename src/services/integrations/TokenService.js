const env = require('../../config/environment');
const AppError = require('../../utils/app-error');
const { sha256, randomToken } = require('../../utils/crypto');

// Access tokens are short-lived JWTs signed by @fastify/jwt (fastify.jwt).
// Refresh tokens are random strings; only their hash is stored, in RefreshToken
// (customers) or AdminRefreshToken (admins). Each refresh rotates the token.

const DAY_MS = 24 * 60 * 60 * 1000;

const signAccessToken = (jwt, ownerId, role) => jwt.sign({ sub: String(ownerId), role });

const createRefreshToken = async (Model, ownerId, refreshDays, ctx = {}) => {
    const token = randomToken();
    await Model.create({
        owner: ownerId,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + refreshDays * DAY_MS),
        ip: ctx.ip,
        userAgent: ctx.userAgent,
    });
    return token;
};

/**
 * Issues an access token and a refresh token.
 * @param {object} options
 * @param {object} options.jwt        fastify.jwt
 * @param {object} options.Model      RefreshToken or AdminRefreshToken
 * @param {string} options.ownerId    user or admin id
 * @param {string} options.role       TOKEN_ROLE value put in the access token
 * @param {number} options.refreshDays refresh token lifetime in days
 * @param {object} [options.ctx]      { ip, userAgent } of the request
 */
const issueTokenPair = async ({ jwt, Model, ownerId, role, refreshDays, ctx }) => ({
    accessToken: signAccessToken(jwt, ownerId, role),
    accessTokenExpiresIn: env.jwt.accessExpiresIn,
    refreshToken: await createRefreshToken(Model, ownerId, refreshDays, ctx),
});

/**
 * Marks a refresh token as used and returns its owner id.
 * Presenting a token that was already used revokes every session of its owner,
 * since it means the token was probably stolen.
 */
const consumeRefreshToken = async (Model, token) => {
    const invalid = AppError.unauthorized('Invalid or expired refresh token', 'REFRESH_TOKEN_INVALID');
    if (!token) throw invalid;

    const now = new Date();
    const stored = await Model.findOne({ tokenHash: sha256(token) });
    if (!stored || stored.expiresAt <= now) throw invalid;

    // The filter on revokedAt makes this safe when two requests use the same token at once
    const consumed = await Model.findOneAndUpdate(
        { _id: stored._id, revokedAt: null },
        { revokedAt: now }
    );

    if (!consumed) {
        await revokeAll(Model, stored.owner);
        throw AppError.unauthorized('Refresh token was already used. Please log in again', 'REFRESH_TOKEN_REUSED');
    }

    return stored.owner;
};

const revokeRefreshToken = async (Model, token) => {
    if (!token) return;
    await Model.updateOne({ tokenHash: sha256(token), revokedAt: null }, { revokedAt: new Date() });
};


const revokeAll = async (Model, ownerId) => {
    await Model.updateMany({ owner: ownerId, revokedAt: null }, { revokedAt: new Date() });
};

module.exports = { signAccessToken, issueTokenPair, consumeRefreshToken, revokeRefreshToken, revokeAll };
