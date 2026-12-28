const { connectDatabase, disconnectDatabase } = require('../../config/database');

// Runs a seeder when its file is started directly (node <file>), not when it is
// required by another seeder: connects, seeds, disconnects, exits 1 on error.
const runSeeder = (callerModule, seed) => {
    if (require.main !== callerModule) return;

    connectDatabase({ info() {}, warn: console.warn, error: console.error })
        .then(seed)
        .then(() => disconnectDatabase())
        .catch(async (err) => {
            console.error('Seeding failed:', err.message);
            await disconnectDatabase();
            process.exit(1);
        });
};

module.exports = runSeeder;
