const mongoose = require('mongoose');

// Builds the schema shared by customer and admin refresh tokens.
// The token itself is never stored, only its SHA-256 hash.
const buildRefreshTokenSchema = (ownerModel) => {
    const schema = new mongoose.Schema(
        {
            owner: { type: mongoose.Schema.Types.ObjectId, ref: ownerModel, required: true, index: true },
            tokenHash: { type: String, required: true, unique: true },
            expiresAt: { type: Date, required: true },
            revokedAt: { type: Date, default: null },
            ip: { type: String },
            userAgent: { type: String },
        },
        { timestamps: true }
    );

    schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

    return schema;
};

const RefreshToken =
    mongoose.models.RefreshToken || mongoose.model('RefreshToken', buildRefreshTokenSchema('User'));

module.exports = RefreshToken;
module.exports.buildRefreshTokenSchema = buildRefreshTokenSchema;
