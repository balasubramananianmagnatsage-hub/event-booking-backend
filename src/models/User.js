const mongoose = require('mongoose');
const { USER_STATUS, AUTH_PROVIDER } = require('../constants');

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        mobile: { type: String, trim: true },
        // Hash only; empty for accounts created through Google
        password: { type: String, select: false },
        profileImage: { type: String, default: null },
        dateOfBirth: { type: Date },
        gender: { type: String, enum: ['male', 'female', 'other'] },
        emailVerified: { type: Boolean, default: false },
        status: {
            type: String,
            enum: Object.values(USER_STATUS),
            default: USER_STATUS.ACTIVE,
            index: true,
        },
        authProvider: {
            type: String,
            enum: Object.values(AUTH_PROVIDER),
            default: AUTH_PROVIDER.LOCAL,
        },
        googleId: { type: String, unique: true, sparse: true, select: false },
        // Access tokens issued before this moment are rejected
        passwordChangedAt: { type: Date },
        lastLoginAt: { type: Date },
    },
    { timestamps: true }
);

userSchema.index({ mobile: 1 }, { unique: true, sparse: true });

// Never send the password hash or Google id to clients
userSchema.set('toJSON', {
    versionKey: false,
    transform: (_doc, ret) => {
        delete ret.password;
        delete ret.googleId;
        return ret;
    },
});

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
