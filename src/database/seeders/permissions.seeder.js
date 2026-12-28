// Stores every permission from constants/permissions.js. Safe to run again:
// existing ones are updated, removed ones are deleted.
const Permission = require('../../models/Permission');
const { PERMISSION_DEFINITIONS } = require('../../constants/permissions');
const runSeeder = require('./run-seeder');

const seedPermissions = async () => {
    await Permission.bulkWrite(
        PERMISSION_DEFINITIONS.map((p) => ({
            updateOne: { filter: { key: p.key }, update: { $set: p }, upsert: true },
        }))
    );
    const { deletedCount } = await Permission.deleteMany({
        key: { $nin: PERMISSION_DEFINITIONS.map((p) => p.key) },
    });

    console.log(`Permissions: ${PERMISSION_DEFINITIONS.length} stored, ${deletedCount} removed`);
};

runSeeder(module, seedPermissions);

module.exports = seedPermissions;
