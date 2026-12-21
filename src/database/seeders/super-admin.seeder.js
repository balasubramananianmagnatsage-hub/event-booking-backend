// Creates the first super admin from SUPER_ADMIN_* in .env. Safe to run again.
// Usage: npm run seed:admin
const env = require('../../config/environment');
const { connectDatabase, disconnectDatabase } = require('../../config/database');
const Admin = require('../../models/Admin');
const { hashPassword, assertStrongPassword } = require('../../utils/password');

const seedSuperAdmin = async () => {
    const { name, email, password } = env.superAdmin;
    if (!email || !password) {
        throw new Error('Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD in .env first');
    }
    if (password.length < 8) throw new Error('SUPER_ADMIN_PASSWORD must be at least 8 characters');
    assertStrongPassword(password);

    const existing = await Admin.findOne({ email: email.toLowerCase() });
    if (existing) {
        console.log(`Super admin already exists: ${existing.email}`);
        return;
    }

    const admin = await Admin.create({
        name,
        email,
        password: await hashPassword(password),
        isSuperAdmin: true,
    });
    console.log(`Super admin created: ${admin.email}`);
};

if (require.main === module) {
    connectDatabase()
        .then(seedSuperAdmin)
        .then(() => disconnectDatabase())
        .catch(async (err) => {
            console.error('Seeding super admin failed:', err.message);
            await disconnectDatabase();
            process.exit(1);
        });
}

module.exports = seedSuperAdmin;
