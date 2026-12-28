// Creates the first super admin from SUPER_ADMIN_* in .env and gives it the
// Super Admin role. Safe to run again. Run `npm run seed` for everything.
const env = require('../../config/environment');
const Admin = require('../../models/Admin');
const Role = require('../../models/Role');
const { ROLE_SLUGS } = require('../../constants/roles');
const { hashPassword, assertStrongPassword } = require('../../utils/password');
const seedRoles = require('./roles.seeder');
const runSeeder = require('./run-seeder');

const seedSuperAdmin = async () => {
    const { name, email, password } = env.superAdmin;
    if (!email || !password) {
        throw new Error('Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD in .env first');
    }
    if (password.length < 8) throw new Error('SUPER_ADMIN_PASSWORD must be at least 8 characters');
    assertStrongPassword(password);

    let role = await Role.findBySlug(ROLE_SLUGS.SUPER_ADMIN);
    if (!role) {
        await seedRoles();
        role = await Role.findBySlug(ROLE_SLUGS.SUPER_ADMIN);
    }

    const existing = await Admin.findByEmail(email);
    if (existing) {
        if (!existing.role) {
            existing.role = role._id;
            await existing.save();
            console.log(`Super admin already exists: ${existing.email} (Super Admin role assigned)`);
        } else {
            console.log(`Super admin already exists: ${existing.email}`);
        }
        return;
    }

    const admin = await Admin.create({
        name,
        email,
        password: await hashPassword(password),
        role: role._id,
    });
    console.log(`Super admin created: ${admin.email}`);
};

runSeeder(module, seedSuperAdmin);

module.exports = seedSuperAdmin;
