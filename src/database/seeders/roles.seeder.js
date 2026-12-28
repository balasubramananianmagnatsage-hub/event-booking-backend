// Creates the built-in roles from constants/roles.js. Safe to run again: their
// name, description and permissions are reset to the constants. Roles created
// from the admin panel are not touched.
const Role = require('../../models/Role');
const { SYSTEM_ROLES } = require('../../constants/roles');
const runSeeder = require('./run-seeder');

const seedRoles = async () => {
    for (const role of SYSTEM_ROLES) {
        await Role.findOneAndUpdate(
            { slug: role.slug },
            { $set: { ...role, isSystem: true, isActive: true } },
            { upsert: true, runValidators: true }
        );
    }
    console.log(`Roles: ${SYSTEM_ROLES.map((r) => r.name).join(', ')}`);
};

runSeeder(module, seedRoles);

module.exports = seedRoles;
