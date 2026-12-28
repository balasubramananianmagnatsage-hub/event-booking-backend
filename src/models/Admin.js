const mongoose = require('mongoose');
const { BaseModel, createSchema, createModel } = require('./base');
const { ADMIN_STATUS } = require('../constants');
require('./Role'); // registers the Role model, so populate('role') always works

const adminSchema = createSchema(
    {
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        mobile: { type: String, trim: true },
        password: { type: String, required: true, select: false },
        // The admin's Role document (its id). Assign by slug, e.g.
        //   admin.role = (await Role.findBySlug('admin'))._id
        // No role means no permissions. The super_admin role passes every check.
        role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', default: null },
        status: {
            type: String,
            enum: Object.values(ADMIN_STATUS),
            default: ADMIN_STATUS.ACTIVE,
        },
        lastLoginAt: { type: Date },
    },
    // isSuperAdmin is worked out from the role, never stored; it is only
    // correct when the role is loaded (populate('role')).
    // role.permissions is loaded for permission checks but not sent to clients.
    { hidden: ['password', 'role.permissions'], jsonVirtuals: ['isSuperAdmin'] }
);

class AdminModel extends BaseModel {
    static findByEmail(email, { withPassword = false } = {}) {
        const query = this.findOne({ email: String(email).trim().toLowerCase() });
        return withPassword ? query.select('+password') : query;
    }

    get isActive() {
        return this.status === ADMIN_STATUS.ACTIVE;
    }

    // These need the role loaded: Admin.findById(id).populate('role')
    // (the admin auth hook does this, so request.admin always has it)
    get isSuperAdmin() {
        return Boolean(this.role?.isSuperAdmin);
    }

    hasPermission(key) {
        return Boolean(this.role?.hasPermission?.(key));
    }
}

module.exports = createModel('Admin', adminSchema, AdminModel);
