const { OAuth2Client } = require('google-auth-library');
const env = require('../../config/environment');
const AppError = require('../../utils/app-error');

let client = null;

// Verifies a Google ID token (the `credential` from Google Sign-In on the frontend)
const verifyIdToken = async (idToken) => {
    if (!env.google.clientId) {
        throw new AppError(501, 'Google login is not configured', 'GOOGLE_NOT_CONFIGURED');
    }
    client = client || new OAuth2Client(env.google.clientId);

    let payload;
    try {
        const ticket = await client.verifyIdToken({ idToken, audience: env.google.clientId });
        payload = ticket.getPayload();
    } catch (err) {
        throw AppError.unauthorized('Invalid Google token', 'GOOGLE_TOKEN_INVALID');
    }

    if (!payload || !payload.email || !payload.email_verified) {
        throw AppError.unauthorized('Google account email is not verified', 'GOOGLE_EMAIL_UNVERIFIED');
    }

    return {
        googleId: payload.sub,
        email: payload.email.toLowerCase(),
        name: payload.name || payload.email.split('@')[0],
        picture: payload.picture || null,
    };
};

module.exports = { verifyIdToken };
