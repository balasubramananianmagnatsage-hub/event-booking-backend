process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-secret-that-is-at-least-32-characters-long';

const buildApp = require('../../src/app');

const buildTestApp = async () => {
    const app = buildApp({ logger: false });
    await app.ready();
    return app;
};

module.exports = buildTestApp;
