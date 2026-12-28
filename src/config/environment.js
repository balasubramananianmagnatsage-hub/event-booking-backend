require('dotenv').config({ quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';

const env = {
    nodeEnv,
    isProduction: nodeEnv === 'production',
    isTest: nodeEnv === 'test',
    port: Number(process.env.PORT) || 3001,
    host: process.env.HOST || '0.0.0.0',
    mongodbUri: process.env.MONGODB_URI,
    corsOrigin: process.env.CORS_ORIGIN || '*',
    appName: process.env.APP_NAME || 'Event Booking',
    // The website, for links in emails (e.g. the organiser onboarding page)
    frontendUrl: (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, ''),

    organizer: {
        inviteExpiresInDays: Number(process.env.ORGANIZER_INVITE_EXPIRES_IN_DAYS) || 7,
    },

    jwt: {
        accessSecret: process.env.JWT_ACCESS_SECRET,
        accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
        refreshExpiresInDays: Number(process.env.JWT_REFRESH_EXPIRES_IN_DAYS) || 7,
        adminRefreshExpiresInDays: Number(process.env.JWT_ADMIN_REFRESH_EXPIRES_IN_DAYS) || 1,
    },

    // Per-IP request limits on auth routes (see config/rate-limit.js).
    // Development defaults are loose so testing in Postman is not blocked.
    rateLimit: {
        enabled: process.env.RATE_LIMIT_ENABLED !== 'false',
        // Every route's max is multiplied by this
        multiplier: Number(process.env.RATE_LIMIT_MULTIPLIER) || (nodeEnv === 'production' ? 1 : 10),
        window: process.env.RATE_LIMIT_WINDOW || (nodeEnv === 'production' ? '15 minutes' : '1 minute'),
    },

    otp: {
        expiresInMinutes: Number(process.env.OTP_EXPIRES_IN_MINUTES) || 10,
        resendCooldownSeconds: Number(process.env.OTP_RESEND_COOLDOWN_SECONDS) || 60,
        maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS) || 5,
    },

    mail: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
        from: process.env.MAIL_FROM || 'Event Booking <no-reply@example.com>',
    },

    google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
    },

    superAdmin: {
        name: process.env.SUPER_ADMIN_NAME || 'Super Admin',
        email: process.env.SUPER_ADMIN_EMAIL,
        password: process.env.SUPER_ADMIN_PASSWORD,
    },
};

module.exports = env;
