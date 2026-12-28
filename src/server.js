require('./alias'); // @models, @services... (see jsconfig.json)
const env = require('./config/environment');
const buildApp = require('./app');
const { connectDatabase, disconnectDatabase } = require('./config/database');

const start = async () => {
    const app = buildApp();

    try {
        await connectDatabase(app.log);
        await app.listen({ port: env.port, host: env.host });
    } catch (err) {
        app.log.error(err, 'Failed to start server');
        process.exit(1);
    }

    const shutdown = async (signal) => {
        app.log.info(`${signal} received, shutting down`);
        try {
            await app.close();
            await disconnectDatabase();
            process.exit(0);
        } catch (err) {
            app.log.error(err, 'Error during shutdown');
            process.exit(1);
        }
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
};

start();
