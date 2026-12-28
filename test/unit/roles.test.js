const { test } = require('tap');
require('../helpers/build-app'); // sets NODE_ENV=test
const db = require('../helpers/db');
const Admin = require('../../src/models/Admin');
const Role = require('../../src/models/Role');
const Permission = require('../../src/models/Permission');
const { PERMISSIONS, ALL_PERMISSIONS } = require('../../src/constants/permissions');
const { ROLE_SLUGS, SYSTEM_ROLES } = require('../../src/constants/roles');
const seedPermissions = require('../../src/database/seeders/permissions.seeder');
const seedRoles = require('../../src/database/seeders/roles.seeder');
const authorize = require('../../src/hooks/authorize-permission.hook');

const adminWithRole = async (slug) => {
    const role = slug ? await Role.findBySlug(slug) : null;
    const admin = await Admin.create({ name: slug || 'none', email: `${slug || 'none'}@example.com`, password: 'x', role: role?._id });
    return Admin.findById(admin._id).populate('role');
};

test('roles and permissions', async (t) => {
    await db.connect('event_booking_test_roles');
    t.teardown(() => db.disconnect());

    const log = console.log;
    console.log = () => {}; // keep seeder output out of the test report
    await seedPermissions();
    await seedRoles();
    await seedRoles(); // running again must not duplicate
    console.log = log;

    await t.test('seeders store every permission and built-in role', async (t) => {
        t.equal(await Permission.countDocuments(), ALL_PERMISSIONS.length);
        t.equal(await Role.countDocuments(), SYSTEM_ROLES.length);
        t.ok((await Role.findBySlug(ROLE_SLUGS.EVENT_MANAGER)).isSystem);

        const grouped = await Permission.listGroupedByModule();
        t.same(grouped.events.map((p) => p.action).sort(), ['create', 'delete', 'publish', 'update', 'view']);
    });

    await t.test('role permission checks', async (t) => {
        const eventManager = await adminWithRole(ROLE_SLUGS.EVENT_MANAGER);
        t.equal(eventManager.hasPermission(PERMISSIONS.EVENTS_CREATE), true);
        t.equal(eventManager.hasPermission(PERMISSIONS.REFUNDS_MANAGE), false);

        const superAdmin = await adminWithRole(ROLE_SLUGS.SUPER_ADMIN);
        t.equal(superAdmin.isSuperAdmin, true);
        t.equal(superAdmin.toJSON().isSuperAdmin, true, 'isSuperAdmin is in API responses');
        t.equal(eventManager.toJSON().isSuperAdmin, false);
        t.equal(eventManager.toJSON().role.name, 'Event Manager', 'role name is sent');
        t.notOk('permissions' in eventManager.toJSON().role, 'role permissions are not sent');
        t.equal(eventManager.hasPermission(PERMISSIONS.EVENTS_CREATE), true, 'but still used for checks');
        const stored = await Admin.collection.findOne({ _id: superAdmin._id });
        t.notOk('isSuperAdmin' in stored, 'isSuperAdmin is never saved to the database');
        t.equal(superAdmin.hasPermission('anything.at_all'), true, 'super admin passes every check');

        const noRole = await adminWithRole(null);
        t.equal(noRole.hasPermission(PERMISSIONS.EVENTS_VIEW), false, 'no role, no permissions');
    });

    await t.test('a role rejects unknown permission keys', async (t) => {
        await t.rejects(Role.create({ name: 'Bad', slug: 'bad', permissions: ['events.fly'] }), { name: 'ValidationError' });
    });

    await t.test('authorize() hook', async (t) => {
        const financeManager = await adminWithRole(ROLE_SLUGS.FINANCE_MANAGER);

        await t.resolves(authorize(PERMISSIONS.REFUNDS_MANAGE)({ admin: financeManager }));
        await t.rejects(authorize(PERMISSIONS.EVENTS_DELETE)({ admin: financeManager }), {
            statusCode: 403,
            code: 'PERMISSION_DENIED',
            errors: [{ permission: 'events.delete' }],
        });
        await t.rejects(authorize(PERMISSIONS.EVENTS_VIEW)({}), { statusCode: 401 });
    });
});
