const mongoose = require('mongoose');
const { BaseModel, createSchema, createModel } = require('./base');

// Schema shared by customer and admin refresh tokens.
// The token itself is never stored, only its SHA-256 hash.
const buildRefreshTokenSchema = (ownerModel) => {
    const schema = createSchema({
        owner: { type: mongoose.Schema.Types.ObjectId, ref: ownerModel, required: true, index: true },
        tokenHash: { type: String, required: true, unique: true },
        expiresAt: { type: Date, required: true },
        revokedAt: { type: Date, default: null },
        ip: { type: String },
        userAgent: { type: String },
    });

    schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

    return schema;
};

// Methods shared by RefreshToken and AdminRefreshToken
class RefreshTokenModel extends BaseModel {
    static findByHash(tokenHash) {
        return this.findOne({ tokenHash });
    }

    // Marks one unused token as used; returns null if it was already used
    static revokeIfActive(id) {
        return this.findOneAndUpdate({ _id: id, revokedAt: null }, { revokedAt: new Date() });
    }

    static revokeAllFor(ownerId) {
        return this.updateMany({ owner: ownerId, revokedAt: null }, { revokedAt: new Date() });
    }

    get isExpired() {
        return this.expiresAt <= new Date();
    }
}

module.exports = createModel('RefreshToken', buildRefreshTokenSchema('User'), RefreshTokenModel);
module.exports.buildRefreshTokenSchema = buildRefreshTokenSchema;
module.exports.RefreshTokenModel = RefreshTokenModel;
