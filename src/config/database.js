const mongoose = require('mongoose');
const env = require('./environment');

mongoose.set('strictQuery', true);

const connectDatabase = async (logger = console) => {
    if (!env.mongodbUri) {
        throw new Error('MONGODB_URI is not set. Copy .env.sample to .env and fill it in.');
    }

    mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
    mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));
    mongoose.connection.on('error', (err) => logger.error(err, 'MongoDB connection error'));

    await mongoose.connect(env.mongodbUri, {
        serverSelectionTimeoutMS: 10000,
    });

    const { host, port, name } = mongoose.connection;
    logger.info(`MongoDB connected: ${host}:${port}/${name}`);

    return mongoose.connection;
};

const disconnectDatabase = async () => {
    await mongoose.disconnect();
};

module.exports = { connectDatabase, disconnectDatabase };
