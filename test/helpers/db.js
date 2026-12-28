const mongoose = require('mongoose');
require('dotenv').config({ quiet: true });

// Same server as MONGODB_URI, but a separate database that the tests may wipe.
// Test files run in parallel, so each file passes its own database name.
const testUri = (dbName) => {
    const url = new URL(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27018/event_booking?directConnection=true');
    url.pathname = `/${dbName}`;
    return url.toString();
};

const connect = async (dbName = 'event_booking_test') => {
    await mongoose.connect(testUri(dbName), { serverSelectionTimeoutMS: 5000 });
    await mongoose.connection.dropDatabase();
    await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
};

const disconnect = async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
};

module.exports = { connect, disconnect };
