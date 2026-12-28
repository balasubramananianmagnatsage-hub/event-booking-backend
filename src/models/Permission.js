const { BaseModel, createSchema, createModel } = require('./base');

// The permissions an admin role can be given, listed by GET /admin/permissions.
// Filled from constants/permissions.js by `npm run seed`.
const permissionSchema = createSchema({
    key: { type: String, required: true, unique: true, trim: true }, // e.g. "events.create"
    module: { type: String, required: true, index: true }, // e.g. "events"
    action: { type: String, required: true }, // e.g. "create"
    description: { type: String, trim: true },
});

class PermissionModel extends BaseModel {
    // { events: [{ key, action, description }, ...], bookings: [...] } for the role editor screen
    static async listGroupedByModule() {
        const permissions = await this.find().sort({ module: 1, key: 1 }).lean();
        return permissions.reduce((groups, p) => {
            (groups[p.module] = groups[p.module] || []).push(p);
            return groups;
        }, {});
    }
}

module.exports = createModel('Permission', permissionSchema, PermissionModel);
