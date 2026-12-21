const mongoose = require('mongoose');
const { OTP_PURPOSE } = require('../constants');

// One pending code per email and purpose; MongoDB deletes it once expiresAt passes.
// Codes are checked against codeHash only. `code` is the readable code, saved
// outside production so developers can see it in Compass or mongosh.
const otpSchema = new mongoose.Schema(
    {
        email: { type: String, required: true, lowercase: true, trim: true },
        purpose: { type: String, required: true, enum: Object.values(OTP_PURPOSE) },
        codeHash: { type: String, required: true },
        code: { type: String }, // development and test only, never in production
        attempts: { type: Number, default: 0 },
        expiresAt: { type: Date, required: true },
    },
    { timestamps: true }
);

otpSchema.index({ email: 1, purpose: 1 }, { unique: true });
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.models.Otp || mongoose.model('Otp', otpSchema);
