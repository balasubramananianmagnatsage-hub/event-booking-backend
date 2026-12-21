const mongoose = require('mongoose');
const { ADMIN_STATUS } = require('../constants');

const adminSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        mobile: { type: String, trim: true },
        password: { type: String, required: true, select: false },
        // Role-based permissions come from the Role model; a super admin bypasses them
        role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', default: null },
        isSuperAdmin: { type: Boolean, default: false },
        status: {
            type: String,
            enum: Object.values(ADMIN_STATUS),
            default: ADMIN_STATUS.ACTIVE,
        },
        passwordChangedAt: { type: Date },
        lastLoginAt: { type: Date },
    },
    { timestamps: true }
);

adminSchema.set('toJSON', {
    versionKey: false,
    transform: (_doc, ret) => {
        delete ret.password;
        return ret;
    },
});

module.exports = mongoose.models.Admin || mongoose.model('Admin', adminSchema);
