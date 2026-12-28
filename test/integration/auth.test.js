const { test } = require('tap');
const buildTestApp = require('../helpers/build-app');
const db = require('../helpers/db');
const { lastOtpFor, post, get } = require('../helpers/auth');
const Admin = require('../../src/models/Admin');
const { hashPassword } = require('../../src/utils/password');

const AUTH = '/api/v1/_o/auth'; // public customer
const ME = '/api/v1/_oa/auth'; // private customer
const ADMIN_AUTH = '/api/v1/admin/_o/auth'; // public admin
const ADMIN = '/api/v1/admin/_oa/auth'; // private admin

test('auth API', async (t) => {
    await db.connect();
    const app = await buildTestApp();
    t.teardown(async () => {
        await app.close();
        await db.disconnect();
    });

    const email = 'jane@example.com';
    let password = 'Secret123';
    let tokens;

    await t.test('rejects invalid and weak input', async (t) => {
        let res = await post(app, `${AUTH}/register`, { email: 'not-an-email', password: 'x' });
        t.equal(res.statusCode, 422);
        t.equal(res.json().error.code, 'VALIDATION_ERROR');

        res = await post(app, `${AUTH}/register`, {
            name: 'Jane', email, mobile: '9876543210', password: 'onlyletters', confirmPassword: 'onlyletters',
        });
        t.equal(res.statusCode, 422);
        t.same(res.json().error.details.map((d) => d.field), ['password'], 'password needs a letter and a number');

        res = await post(app, `${AUTH}/register`, {
            name: 'Jane', email, mobile: '9876543210', password, confirmPassword: 'Other1234',
        });
        t.equal(res.statusCode, 422);
        t.same(res.json().error.details, [{ field: 'confirmPassword', message: 'Confirm Password must match Password' }]);
    });

    await t.test('registers and requires email verification', async (t) => {
        let res = await post(app, `${AUTH}/register`, { name: 'Jane Doe', email, mobile: '9876543210', password, confirmPassword: password });
        t.equal(res.statusCode, 201);
        t.equal(res.json().data.user.email, email);
        t.notOk('password' in res.json().data.user, 'password hash is not returned');

        res = await post(app, `${AUTH}/register`, { name: 'Jane', email, mobile: '9123456780', password, confirmPassword: password });
        t.equal(res.statusCode, 409);

        res = await post(app, `${AUTH}/login`, { email, password });
        t.equal(res.statusCode, 403);
        t.equal(res.json().error.code, 'EMAIL_NOT_VERIFIED');

        res = await post(app, `${AUTH}/resend-otp`, { email });
        t.equal(res.statusCode, 429, 'resend is limited by the cooldown');
    });

    await t.test('verifies email with the OTP and signs in', async (t) => {
        let res = await post(app, `${AUTH}/verify-email`, { email, otp: '000000' });
        t.equal(res.statusCode, 400);

        res = await post(app, `${AUTH}/verify-email`, { email, otp: lastOtpFor(email) });
        t.equal(res.statusCode, 200);
        tokens = res.json().data;
        t.ok(tokens.accessToken && tokens.refreshToken);
        t.equal(tokens.user.emailVerified, true);

        res = await get(app, `${ME}/me`, tokens.accessToken);
        t.equal(res.statusCode, 200);
        t.equal(res.json().data.user.email, email);

        res = await get(app, `${ME}/me`);
        t.equal(res.statusCode, 401);
    });

    await t.test('login rejects a wrong password', async (t) => {
        const res = await post(app, `${AUTH}/login`, { email, password: 'Wrong1234' });
        t.equal(res.statusCode, 401);
        t.equal(res.json().error.code, 'INVALID_CREDENTIALS');
    });

    await t.test('rotates refresh tokens and detects reuse', async (t) => {
        const login = (await post(app, `${AUTH}/login`, { email, password })).json().data;

        let res = await post(app, `${AUTH}/refresh-token`, { refreshToken: login.refreshToken });
        t.equal(res.statusCode, 200);
        const rotated = res.json().data;
        t.not(rotated.refreshToken, login.refreshToken);

        res = await post(app, `${AUTH}/refresh-token`, { refreshToken: login.refreshToken });
        t.equal(res.statusCode, 401);
        t.equal(res.json().error.code, 'REFRESH_TOKEN_REUSED');

        res = await post(app, `${AUTH}/refresh-token`, { refreshToken: rotated.refreshToken });
        t.equal(res.statusCode, 401, 'reuse revokes the newer token too');
    });

    await t.test('logout revokes the refresh token', async (t) => {
        const login = (await post(app, `${AUTH}/login`, { email, password })).json().data;

        let res = await post(app, `${AUTH}/logout`, { refreshToken: login.refreshToken });
        t.equal(res.statusCode, 200);

        res = await post(app, `${AUTH}/refresh-token`, { refreshToken: login.refreshToken });
        t.equal(res.statusCode, 401);
    });

    await t.test('change password invalidates older tokens', async (t) => {
        const login = (await post(app, `${AUTH}/login`, { email, password })).json().data;

        let res = await post(app, `${ME}/change-password`, { currentPassword: 'Wrong1234', newPassword: 'Newer1234', confirmPassword: 'Newer1234' }, login.accessToken);
        t.equal(res.statusCode, 400);

        res = await post(app, `${ME}/change-password`, { currentPassword: password, newPassword: 'Newer1234', confirmPassword: 'Newer1234' }, login.accessToken);
        t.equal(res.statusCode, 200);
        const fresh = res.json().data;
        password = 'Newer1234';

        res = await get(app, `${ME}/me`, login.accessToken);
        t.equal(res.statusCode, 401);
        t.equal(res.json().error.code, 'TOKEN_REVOKED');

        res = await get(app, `${ME}/me`, fresh.accessToken);
        t.equal(res.statusCode, 200);

        res = await post(app, `${AUTH}/refresh-token`, { refreshToken: login.refreshToken });
        t.equal(res.statusCode, 401);
    });

    await t.test('forgot and reset password with an OTP', async (t) => {
        let res = await post(app, `${AUTH}/forgot-password`, { email: 'nobody@example.com' });
        t.equal(res.statusCode, 200, 'unknown email gets the same answer');

        res = await post(app, `${AUTH}/forgot-password`, { email });
        t.equal(res.statusCode, 200);

        res = await post(app, `${AUTH}/reset-password`, { email, otp: '123456', password: 'Reset1234', confirmPassword: 'Reset1234' });
        t.equal(res.statusCode, 400);

        res = await post(app, `${AUTH}/reset-password`, { email, otp: lastOtpFor(email), password: 'Reset1234', confirmPassword: 'Reset1234' });
        t.equal(res.statusCode, 200);

        res = await post(app, `${AUTH}/login`, { email, password });
        t.equal(res.statusCode, 401, 'old password no longer works');

        res = await post(app, `${AUTH}/login`, { email, password: 'Reset1234' });
        t.equal(res.statusCode, 200);
        tokens = res.json().data;
    });

    await t.test('admin auth is separate from customer auth', async (t) => {
        await Admin.create({
            name: 'Root',
            email: 'admin@example.com',
            password: await hashPassword('Admin1234'),
            isSuperAdmin: true,
        });

        let res = await post(app, `${ADMIN_AUTH}/login`, { email, password: 'Reset1234' });
        t.equal(res.statusCode, 401, 'customer credentials do not work for admin login');

        res = await post(app, `${ADMIN_AUTH}/login`, { email: 'admin@example.com', password: 'Admin1234' });
        t.equal(res.statusCode, 200);
        const admin = res.json().data;

        res = await get(app, `${ADMIN}/me`, admin.accessToken);
        t.equal(res.statusCode, 200);
        t.equal(res.json().data.admin.email, 'admin@example.com');

        res = await get(app, `${ADMIN}/me`, tokens.accessToken);
        t.equal(res.statusCode, 401, 'customer token is refused on admin routes');

        res = await get(app, `${ME}/me`, admin.accessToken);
        t.equal(res.statusCode, 401, 'admin token is refused on customer routes');

        res = await post(app, `${ADMIN_AUTH}/refresh-token`, { refreshToken: tokens.refreshToken });
        t.equal(res.statusCode, 401, 'customer refresh token is refused for admins');

        res = await post(app, `${ADMIN_AUTH}/refresh-token`, { refreshToken: admin.refreshToken });
        t.equal(res.statusCode, 200);
    });
});
