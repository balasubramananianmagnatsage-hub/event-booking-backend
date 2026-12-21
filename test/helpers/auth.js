const { outbox } = require('../../src/services/integrations/EmailService');

// Latest 6-digit code mailed to this address (the test env keeps mails in memory)
const lastOtpFor = (email) => {
    const mail = [...outbox].reverse().find((m) => m.to === email && /\b\d{6}\b/.test(m.text));
    if (!mail) throw new Error(`No OTP mail found for ${email}`);
    return mail.text.match(/\b(\d{6})\b/)[1];
};

const post = (app, url, payload, token) =>
    app.inject({
        method: 'POST',
        url,
        payload,
        headers: token ? { authorization: `Bearer ${token}` } : {},
    });

const get = (app, url, token) =>
    app.inject({ method: 'GET', url, headers: token ? { authorization: `Bearer ${token}` } : {} });

module.exports = { lastOtpFor, post, get };
