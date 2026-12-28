const { BaseModel, createSchema, createModel } = require('./base');
const { USER_STATUS, AUTH_PROVIDER } = require('../constants');

const userSchema = createSchema(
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
    { hidden: ['password', 'googleId'] } // never sent to clients
);

userSchema.index({ mobile: 1 }, { unique: true, sparse: true });

class UserModel extends BaseModel {
    static findByEmail(email, { withPassword = false } = {}) {
        const query = this.findOne({ email: String(email).trim().toLowerCase() });
        return withPassword ? query.select('+password') : query;
    }

    static isMobileTaken(mobile) {
        return this.existsBy({ mobile });
    }

    get isActive() {
        return this.status === USER_STATUS.ACTIVE;
    }
}

module.exports = createModel('User', userSchema, UserModel);
