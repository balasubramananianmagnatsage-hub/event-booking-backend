const { test } = require('tap');
const buildTestApp = require('../helpers/build-app');
const { connect, disconnect } = require('../helpers/db');
const { post, get } = require('../helpers/auth');
const { Admin, Role } = require('../../src/models');
const { hashPassword } = require('../../src/utils/password');
const { SYSTEM_ROLES, ROLE_SLUGS } = require('../../src/constants/roles');

const LOGIN = '/api/v1/admin/_o/auth/login';
const CATEGORIES = '/api/v1/admin/_oa/categories';

const send = (app, method, url, payload, token) =>
    app.inject({ method, url, payload, headers: { authorization: `Bearer ${token}` } });

const adminWithRole = async (app, slug, email) => {
    const definition = SYSTEM_ROLES.find((r) => r.slug === slug);
    const role = await Role.create({ ...definition, isSystem: true });
    await Admin.create({ name: slug, email, password: await hashPassword('Admin1234'), role: role._id });
    const res = await post(app, LOGIN, { email, password: 'Admin1234' });
    return res.json().data.accessToken;
};

test('admin category API', async (t) => {
    await connect('event_booking_test_categories');
    const app = await buildTestApp();
    t.teardown(async () => {
        await app.close();
        await disconnect();
    });

    const token = await adminWithRole(app, ROLE_SLUGS.SUPER_ADMIN, 'root@example.com');
    let music;

    await t.test('create makes the slug from the name', async (t) => {
        const res = await send(app, 'POST', CATEGORIES, { name: '  Music & Concerts ', description: 'Live music', sortOrder: 2 }, token);
        t.equal(res.statusCode, 201);
        music = res.json().data.category;
        t.equal(music.name, 'Music & Concerts', 'name is trimmed');
        t.equal(music.slug, 'music-and-concerts');
        t.equal(music.status, 'active');
        t.equal(music.isActive, true);
    });

    await t.test('create validates every field at once', async (t) => {
        const res = await send(app, 'POST', CATEGORIES, { name: 'x', image: 'not a url', status: 'nope' }, token);
        t.equal(res.statusCode, 422);
        t.same(res.json().error.details.map((d) => d.field).sort(), ['description', 'image', 'name', 'status']);
    });

    await t.test('names are unique ignoring case', async (t) => {
        const res = await send(app, 'POST', CATEGORIES, { name: 'MUSIC & CONCERTS', description: 'Again' }, token);
        t.equal(res.statusCode, 409);
        t.equal(res.json().error.code, 'CATEGORY_NAME_TAKEN');
    });

    await t.test('list, search and filter', async (t) => {
        await send(app, 'POST', CATEGORIES, { name: 'Technology', description: 'Tech', sortOrder: 1 }, token);
        await send(app, 'POST', CATEGORIES, { name: 'Sports', description: 'Sports', status: 'inactive' }, token);

        let res = await get(app, CATEGORIES, token);
        t.equal(res.statusCode, 200);
        t.same(res.json().data.items.map((c) => c.name), ['Sports', 'Technology', 'Music & Concerts'], 'by sort order');
        t.equal(res.json().data.pagination.total, 3);

        res = await get(app, `${CATEGORIES}?search=tech`, token);
        t.same(res.json().data.items.map((c) => c.name), ['Technology']);

        res = await get(app, `${CATEGORIES}?status=inactive&page=1&limit=10`, token);
        t.same(res.json().data.items.map((c) => c.name), ['Sports']);
    });

    await t.test('get, update and change status', async (t) => {
        let res = await get(app, `${CATEGORIES}/${music._id}`, token);
        t.equal(res.json().data.category.name, 'Music & Concerts');

        res = await send(app, 'PUT', `${CATEGORIES}/${music._id}`, { name: 'Music', image: 'https://cdn.example.com/m.jpg' }, token);
        t.equal(res.statusCode, 200);
        t.equal(res.json().data.category.name, 'Music');
        t.equal(res.json().data.category.slug, 'music-and-concerts', 'slug kept so links still work');
        t.equal(res.json().data.category.image, 'https://cdn.example.com/m.jpg');

        res = await send(app, 'PUT', `${CATEGORIES}/${music._id}`, { name: 'technology' }, token);
        t.equal(res.statusCode, 409, 'cannot take another category\'s name');

        res = await send(app, 'PATCH', `${CATEGORIES}/${music._id}/status`, { status: 'INACTIVE' }, token);
        t.equal(res.statusCode, 200);
        t.equal(res.json().data.category.status, 'inactive');
    });

    await t.test('bad and unknown ids', async (t) => {
        let res = await get(app, `${CATEGORIES}/123`, token);
        t.equal(res.statusCode, 422);
        res = await get(app, `${CATEGORIES}/${'a'.repeat(24)}`, token);
        t.equal(res.statusCode, 404);
    });

    await t.test('delete removes the category and frees its name', async (t) => {
        let res = await send(app, 'DELETE', `${CATEGORIES}/${music._id}`, undefined, token);
        t.equal(res.statusCode, 200);
        res = await get(app, `${CATEGORIES}/${music._id}`, token);
        t.equal(res.statusCode, 404);
        res = await send(app, 'POST', CATEGORIES, { name: 'Music', description: 'New' }, token);
        t.equal(res.statusCode, 201);
    });

    await t.test('needs the categories permissions', async (t) => {
        const support = await adminWithRole(app, ROLE_SLUGS.SUPPORT_STAFF, 'support@example.com');
        const res = await get(app, CATEGORIES, support);
        t.equal(res.statusCode, 403);
        t.equal(res.json().error.code, 'PERMISSION_DENIED');

        const anonymous = await app.inject({ method: 'GET', url: CATEGORIES });
        t.equal(anonymous.statusCode, 401);
    });
});
