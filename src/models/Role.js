const { BaseModel, createSchema, createModel } = require('./base');
const { ALL_PERMISSIONS } = require('../constants/permissions');
const { ROLE_SLUGS } = require('../constants/roles');

// An admin role: a named list of permission keys. Admin.role points here.
const roleSchema = createSchema({
    name: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true }, // e.g. "event_manager"
    description: { type: String, trim: true, maxlength: 255 },
    permissions: {
        type: [{ type: String, enum: ALL_PERMISSIONS }],
        default: [],
    },
    // Built-in roles from constants/roles.js: cannot be deleted from the panel
    isSystem: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
});

class RoleModel extends BaseModel {
    static findBySlug(slug) {
        return this.findOne({ slug });
    }

    get isSuperAdmin() {
        return this.slug === ROLE_SLUGS.SUPER_ADMIN;
    }

    // Super Admin passes every check; an inactive role passes none
    hasPermission(key) {
        if (!this.isActive) return false;
        return this.isSuperAdmin || this.permissions.includes(key);
    }
}

module.exports = createModel('Role', roleSchema, RoleModel);
