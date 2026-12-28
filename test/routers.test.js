const { test } = require('tap');
const buildTestApp = require('./helpers/build-app');

test('Requests the "/healthcheck" route', async (t) => {
    const app = await buildTestApp();
    t.teardown(() => app.close());

    const response = await app.inject({ method: 'GET', url: '/healthcheck' });
    t.equal(response.statusCode, 200, 'Success Response');
    t.equal(response.json().success, true);
});

test('Requests the "/*" route', async (t) => {
    const app = await buildTestApp();
    t.teardown(() => app.close());

    const response = await app.inject({ method: 'GET', url: '/' });
    t.equal(response.statusCode, 404, 'Failure Response');
    t.equal(response.json().error.code, 'ROUTE_NOT_FOUND');
});

test('Validation lists every invalid field', async (t) => {
    const app = await buildTestApp();
    t.teardown(() => app.close());

    const response = await app.inject({ method: 'POST', url: '/api/v1/_o/auth/register', payload: {} });
    t.equal(response.statusCode, 422);
    t.same(response.json().error.details, [
        { field: 'name', message: 'Name is required' },
        { field: 'email', message: 'Email is required' },
        { field: 'mobile', message: 'Mobile is required' },
        { field: 'password', message: 'Password is required' },
        { field: 'confirmPassword', message: 'Confirm Password is required' },
    ]);
});
