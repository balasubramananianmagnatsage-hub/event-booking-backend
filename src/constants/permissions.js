// Every admin permission, as "<module>.<action>". Roles hold lists of these keys
// and routes require them with the authorize() hook:
//   fastify.post('/', { onRequest: [authorize(PERMISSIONS.EVENTS_CREATE)] }, ...)
// Add new keys here, then run `npm run seed` to store them.

const PERMISSION_GROUPS = Object.freeze([
    { module: 'dashboard', label: 'Dashboard', actions: ['view'] },
    { module: 'categories', label: 'Categories', actions: ['view', 'create', 'update', 'delete'] },
    { module: 'events', label: 'Events', actions: ['view', 'create', 'update', 'delete', 'publish'] },
    { module: 'venues', label: 'Venues', actions: ['view', 'create', 'update', 'delete'] },
    { module: 'tickets', label: 'Ticket types and pricing', actions: ['view', 'create', 'update', 'delete'] },
    { module: 'bookings', label: 'Bookings', actions: ['view', 'update', 'cancel', 'check_in'] },
    { module: 'users', label: 'Customers', actions: ['view', 'manage'] },
    { module: 'payments', label: 'Payments', actions: ['view'] },
    { module: 'refunds', label: 'Refunds', actions: ['view', 'manage'] },
    { module: 'coupons', label: 'Coupons', actions: ['view', 'manage'] },
    { module: 'organizers', label: 'Organizers', actions: ['view', 'manage'] },
    { module: 'reviews', label: 'Reviews', actions: ['view', 'manage'] },
    { module: 'reports', label: 'Reports', actions: ['view', 'export'] },
    { module: 'cms', label: 'CMS content', actions: ['manage'] },
    { module: 'banner', label: 'Banner Management', actions: ['manage'] },
    { module: 'notifications', label: 'Notifications', actions: ['manage'] },
    { module: 'settings', label: 'Settings', actions: ['manage'] },
    { module: 'roles', label: 'Roles and permissions', actions: ['view', 'manage'] },
    { module: 'admins', label: 'Admin users', actions: ['view', 'manage'] },
    { module: 'audit_logs', label: 'Audit logs', actions: ['view'] },
]);

// { EVENTS_CREATE: 'events.create', ... } for use in code without typos
const PERMISSIONS = Object.freeze(
    Object.fromEntries(
        PERMISSION_GROUPS.flatMap(({ module, actions }) =>
            actions.map((action) => [`${module}_${action}`.toUpperCase(), `${module}.${action}`])
        )
    )
);

const ALL_PERMISSIONS = Object.freeze(Object.values(PERMISSIONS));

// Permission documents for the database: { key, module, action, description }
const PERMISSION_DEFINITIONS = Object.freeze(
    PERMISSION_GROUPS.flatMap(({ module, label, actions }) =>
        actions.map((action) => ({
            key: `${module}.${action}`,
            module,
            action,
            description: `${action.replace(/_/g, ' ')} - ${label}`,
        }))
    )
);

module.exports = { PERMISSION_GROUPS, PERMISSIONS, ALL_PERMISSIONS, PERMISSION_DEFINITIONS };
