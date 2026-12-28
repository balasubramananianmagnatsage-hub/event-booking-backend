const { PERMISSIONS: P, ALL_PERMISSIONS } = require('./permissions');

// Built-in roles from the requirements (3.1), created by `npm run seed`.
// They are marked isSystem: they cannot be deleted, and seeding again resets
// their permissions to these lists. Admins can create more roles from the panel.

const ROLE_SLUGS = Object.freeze({
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    EVENT_MANAGER: 'event_manager',
    BOOKING_MANAGER: 'booking_manager',
    FINANCE_MANAGER: 'finance_manager',
    SUPPORT_STAFF: 'support_staff',
});

const SYSTEM_ROLES = Object.freeze([
    {
        slug: ROLE_SLUGS.SUPER_ADMIN,
        name: 'Super Admin',
        description: 'Full system access. Always passes every permission check',
        permissions: ALL_PERMISSIONS,
    },
    {
        slug: ROLE_SLUGS.ADMIN,
        name: 'Admin',
        description: 'General platform operations',
        // Everything except managing roles, admin users and settings
        permissions: ALL_PERMISSIONS.filter(
            (key) => ![P.ROLES_MANAGE, P.ADMINS_MANAGE, P.SETTINGS_MANAGE].includes(key)
        ),
    },
    {
        slug: ROLE_SLUGS.EVENT_MANAGER,
        name: 'Event Manager',
        description: 'Events, categories, venues and tickets',
        permissions: [
            P.DASHBOARD_VIEW,
            P.CATEGORIES_VIEW, P.CATEGORIES_CREATE, P.CATEGORIES_UPDATE, P.CATEGORIES_DELETE,
            P.EVENTS_VIEW, P.EVENTS_CREATE, P.EVENTS_UPDATE, P.EVENTS_DELETE, P.EVENTS_PUBLISH,
            P.VENUES_VIEW, P.VENUES_CREATE, P.VENUES_UPDATE, P.VENUES_DELETE,
            P.TICKETS_VIEW, P.TICKETS_CREATE, P.TICKETS_UPDATE, P.TICKETS_DELETE,
        ],
    },
    {
        slug: ROLE_SLUGS.BOOKING_MANAGER,
        name: 'Booking Manager',
        description: 'Bookings and cancellations',
        permissions: [
            P.DASHBOARD_VIEW, P.EVENTS_VIEW,
            P.BOOKINGS_VIEW, P.BOOKINGS_UPDATE, P.BOOKINGS_CANCEL, P.BOOKINGS_CHECK_IN,
            P.USERS_VIEW,
        ],
    },
    {
        slug: ROLE_SLUGS.FINANCE_MANAGER,
        name: 'Finance Manager',
        description: 'Payments, refunds and finance reports',
        permissions: [
            P.DASHBOARD_VIEW, P.BOOKINGS_VIEW,
            P.PAYMENTS_VIEW, P.REFUNDS_VIEW, P.REFUNDS_MANAGE,
            P.COUPONS_VIEW, P.REPORTS_VIEW, P.REPORTS_EXPORT,
        ],
    },
    {
        slug: ROLE_SLUGS.SUPPORT_STAFF,
        name: 'Support Staff',
        description: 'Customer and booking support',
        permissions: [P.DASHBOARD_VIEW, P.EVENTS_VIEW, P.BOOKINGS_VIEW, P.BOOKINGS_CHECK_IN, P.USERS_VIEW, P.REVIEWS_VIEW],
    },
]);

module.exports = { ROLE_SLUGS, SYSTEM_ROLES };
