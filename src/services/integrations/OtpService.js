const env = require('../../config/environment');
const Otp = require('../../models/Otp');
const AppError = require('../../utils/app-error');
const { sha256, randomDigits, safeEqual } = require('../../utils/crypto');

const hashCode = (email, purpose, code) => sha256(`${email}:${purpose}:${code}`);

// Creates a new code for this email and purpose, replacing any earlier one.
// Throws a 429 AppError when the previous code was sent too recently.
const issue = async (email, purpose) => {
    const existing = await Otp.findOne({ email, purpose }).lean();
    if (existing) {
        const elapsedSeconds = (Date.now() - existing.updatedAt.getTime()) / 1000;
        const waitSeconds = Math.ceil(env.otp.resendCooldownSeconds - elapsedSeconds);
        if (waitSeconds > 0) {
            throw AppError.tooManyRequests(
                `Please wait ${waitSeconds} seconds before requesting a new code`,
                'OTP_COOLDOWN'
            );
        }
    }

    const code = randomDigits(6);
    await Otp.findOneAndUpdate(
        { email, purpose },
        {
            codeHash: hashCode(email, purpose, code),
            // Readable copy for developers; production keeps only the hash
            ...(env.isProduction ? {} : { code }),
            attempts: 0,
            expiresAt: new Date(Date.now() + env.otp.expiresInMinutes * 60 * 1000),
        },
        { upsert: true, setDefaultsOnInsert: true }
    );

    return code;
};

// Checks a code and deletes it once used. Each wrong guess counts towards the attempt limit.
const verify = async (email, purpose, code) => {
    const otp = await Otp.findOne({ email, purpose });

    if (!otp || otp.expiresAt <= new Date()) {
        throw AppError.badRequest('Invalid or expired OTP', 'OTP_INVALID');
    }

    if (otp.attempts >= env.otp.maxAttempts) {
        await otp.deleteOne();
        throw AppError.badRequest('Too many wrong attempts. Please request a new code', 'OTP_ATTEMPTS_EXCEEDED');
    }

    if (!safeEqual(hashCode(email, purpose, code), otp.codeHash)) {
        await Otp.updateOne({ _id: otp._id }, { $inc: { attempts: 1 } });
        throw AppError.badRequest('Invalid or expired OTP', 'OTP_INVALID');
    }

    await otp.deleteOne();
};

module.exports = { issue, verify };
