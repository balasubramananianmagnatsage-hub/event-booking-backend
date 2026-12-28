// Runs every seeder in order. Usage: npm run seed
const seedPermissions = require('./permissions.seeder');
const seedRoles = require('./roles.seeder');
const seedSuperAdmin = require('./super-admin.seeder');
const runSeeder = require('./run-seeder');

const seedAll = async () => {
    await seedPermissions();
    await seedRoles();
    await seedSuperAdmin();
};

runSeeder(module, seedAll);

module.exports = seedAll;
