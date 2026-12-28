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

// ─── Organisers ──────────────────────────────────────────────────────

const simpleLayout = (name, paragraphs, link) => `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto;">
        <h2 style="color: #333;">Hello ${escapeHtml(name)},</h2>
        ${paragraphs.map((p) => `<p style="color: #555; line-height: 1.6;">${p}</p>`).join('')}
        ${link ? `<p><a href="${escapeHtml(link.url)}" style="display: inline-block; padding: 12px 22px; background: #4A3AFF; color: #fff; border-radius: 8px; text-decoration: none; font-weight: bold;">${escapeHtml(link.label)}</a></p>` : ''}
        <p style="color: #777; font-size: 12px; margin-top: 30px;">The ${escapeHtml(env.appName)} Team</p>
    </div>`;

const formatDate = (date) => new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

/** The onboarding link for a new organiser */
const sendOrganizerInvite = (to, name, url, expiresAt) =>
    send({
        to,
        subject: `Complete your organiser profile - ${env.appName}`,
        html: simpleLayout(name, [
            `${escapeHtml(env.appName)} has invited you to sell tickets as an organiser.`,
            'Fill in your details and upload your documents. It takes about ten minutes, and you can come back with the same link.',
            `This link expires on ${formatDate(expiresAt)}.`,
        ], { url, label: 'Complete your profile' }),
        text: `${env.appName} has invited you to sell tickets as an organiser. Complete your profile: ${url} (expires ${formatDate(expiresAt)}).`,
    });

/** Sent back for changes: the admin's note, word for word, and the reopened link */
const sendOrganizerChangesRequested = (to, name, note, url, expiresAt) =>
    send({
        to,
        subject: `Changes needed on your organiser profile - ${env.appName}`,
        html: simpleLayout(name, [
            'We reviewed your organiser profile and need a few changes:',
            `<em>${escapeHtml(note)}</em>`,
            `Your link is open again until ${formatDate(expiresAt)}.`,
        ], { url, label: 'Update your profile' }),
        text: `We need a few changes to your organiser profile:\n\n${note}\n\nUpdate it here: ${url} (open until ${formatDate(expiresAt)}).`,
    });

const sendOrganizerVerified = (to, name) =>
    send({
        to,
        subject: `You are verified - ${env.appName}`,
        html: simpleLayout(name, ['Your organiser profile is verified. Your events can now be published and go on sale.']),
        text: 'Your organiser profile is verified. Your events can now be published and go on sale.',
    });

const sendOrganizerRejected = (to, name, reason) =>
    send({
        to,
        subject: `Your organiser application - ${env.appName}`,
        html: simpleLayout(name, ['We could not approve your organiser profile.', `<em>${escapeHtml(reason)}</em>`]),
        text: `We could not approve your organiser profile.\n\n${reason}`,
    });

module.exports = {
    send,
    sendVerificationOtp,
    sendPasswordResetOtp,
    sendWelcome,
    sendOrganizerInvite,
    sendOrganizerChangesRequested,
    sendOrganizerVerified,
    sendOrganizerRejected,
    outbox,
};
