const env = require('../../config/environment');
const { getTransporter } = require('../../config/mail');

// Without SMTP settings, mails are not sent: in tests they are kept in `outbox`,
// in development they are printed to the console so OTPs can still be used.
const outbox = [];

const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const send = async ({ to, subject, html, text }) => {
    const transporter = getTransporter();

    if (!transporter) {
        if (env.isProduction) {
            throw new Error('SMTP is not configured: set SMTP_HOST in the environment');
        }
        if (env.isTest) {
            outbox.push({ to, subject, html, text });
        } else {
            console.info(`[mail] SMTP not configured, not sent. To: ${to} | ${subject}\n${text}`);
        }
        return;
    }

    await transporter.sendMail({ from: env.mail.from, to, subject, html, text });
};

const otpLayout = (name, intro, code) => `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
        <h2 style="color: #333;">Hello ${escapeHtml(name)},</h2>
        <p style="color: #555; line-height: 1.6;">${intro}</p>
        <p style="font-size: 28px; letter-spacing: 6px; font-weight: bold; color: #111;">${code}</p>
        <p style="color: #555;">This code expires in ${env.otp.expiresInMinutes} minutes.</p>
        <p style="color: #777; font-size: 12px; margin-top: 30px;">
            If you did not request this, you can ignore this email.<br>The ${escapeHtml(env.appName)} Team
        </p>
    </div>`;

const sendVerificationOtp = (to, name, code) =>
    send({
        to,
        subject: `Verify your email - ${env.appName}`,
        html: otpLayout(name, 'Use this code to verify your email address:', code),
        text: `Your email verification code is ${code}. It expires in ${env.otp.expiresInMinutes} minutes.`,
    });

const sendPasswordResetOtp = (to, name, code) =>
    send({
        to,
        subject: `Reset your password - ${env.appName}`,
        html: otpLayout(name, 'We received a request to reset your password. Use this code:', code),
        text: `Your password reset code is ${code}. It expires in ${env.otp.expiresInMinutes} minutes.`,
    });

const sendWelcome = (to, name) =>
    send({
        to,
        subject: `Welcome to ${env.appName}`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
                <h2 style="color: #333;">Welcome ${escapeHtml(name)}!</h2>
                <p style="color: #555; line-height: 1.6;">Your account is ready. Start discovering events now.</p>
            </div>`,
        text: `Welcome ${name}! Your account is ready.`,
    });

module.exports = { send, sendVerificationOtp, sendPasswordResetOtp, sendWelcome, outbox };
