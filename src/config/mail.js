const nodemailer = require('nodemailer');
const env = require('./environment');

let transporter = null;

// Returns the SMTP transporter, or null when SMTP_HOST is not configured
const getTransporter = () => {
    if (!env.mail.host) return null;

    if (!transporter) {
        transporter = nodemailer.createTransport({
            host: env.mail.host,
            port: env.mail.port,
            secure: env.mail.secure,
            auth: env.mail.user ? { user: env.mail.user, pass: env.mail.pass } : undefined,
        });
    }

    return transporter;
};

module.exports = { getTransporter };
