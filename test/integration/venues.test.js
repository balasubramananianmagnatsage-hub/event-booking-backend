const { test } = require('tap');
const mongoose = require('mongoose');
const buildTestApp = require('../helpers/build-app');
const { connect, disconnect } = require('../helpers/db');
const { post, get } = require('../helpers/auth');
const { Admin, Role, Event } = require('../../src/models');
const { hashPassword } = require('../../src/utils/password');
const { SYSTEM_ROLES, ROLE_SLUGS } = require('../../src/constants/roles');

const LOGIN = '/api/v1/admin/_o/auth/login';
const VENUES = '/api/v1/admin/_oa/venues';

const send = (app, method, url, payload, token) =>
    app.inject({ method, url, payload, headers: { authorization: `Bearer ${token}` } });

const phoenix = {
    name: 'Phoenix Marketcity',
    address: '207 Nagar Road, Viman Nagar',
    city: 'Pune',
    postalCode: '411014',
    latitude: 18.5621,
    longitude: 73.9188,
    capacity: 2500,
    contactPhone: '+91 20 6677 1200',
};

test('admin venue API', async (t) => {
    await connect('event_booking_test_venues');
    const app = await buildTestApp();
    t.teardown(async () => {
        await app.close();
        await disconnect();
    });

    const role = await Role.create({ ...SYSTEM_ROLES.find((r) => r.slug === ROLE_SLUGS.SUPER_ADMIN), isSystem: true });
    const admin = await Admin.create({ name: 'Priya', email: 'priya@example.com', password: await hashPassword('Admin1234'), role: role._id });
    const token = (await post(app, LOGIN, { email: 'priya@example.com', password: 'Admin1234' })).json().data.accessToken;
    let venue;

    await t.test('Add venue with the form fields', async (t) => {
        const res = await send(app, 'POST', VENUES, phoenix, token);
        t.equal(res.statusCode, 201, res.body);
        venue = res.json().data.venue;
        t.equal(venue.contactPhone, '+91 20 6677 1200');
        t.equal(venue.status, 'active');
        t.notOk('location' in venue, 'GeoJSON copy is not sent');
        t.equal(venue.createdBy, String(admin._id));
    });

    await t.test('required fields and bad values are all reported', async (t) => {
        const res = await send(app, 'POST', VENUES, { latitude: 200, contactPhone: 'call me', state: 'MH' }, token);
        t.equal(res.statusCode, 422);
        t.same(
            res.json().error.details.map((d) => d.field).sort(),
            ['address', 'capacity', 'city', 'contactPhone', 'latitude', 'name', 'postalCode']
        );
    });

    await t.test('same name in the same city is refused', async (t) => {
        const res = await send(app, 'POST', VENUES, { ...phoenix, name: 'phoenix marketcity' }, token);
        t.equal(res.statusCode, 409);
        t.equal(res.json().error.code, 'VENUE_NAME_TAKEN');
    });

    await t.test('list with event counts, city filter and cities dropdown', async (t) => {
        await send(app, 'POST', VENUES, { ...phoenix, name: 'Jio World Garden', city: 'Mumbai', latitude: undefined, longitude: undefined }, token);
        const day = 864e5;
        const at = (d) => new Date(Date.now() + d * day);
        await Event.create(
            [1, 2].map((n) => ({
                title: `Gig ${n}`, description: 'x', categoryId: new mongoose.Types.ObjectId(), organizerId: new mongoose.Types.ObjectId(),
                venueId: venue._id, startsAt: at(10), endsAt: at(10.1), registrationOpensAt: at(-1), registrationClosesAt: at(9),
                maxCapacity: 100, createdBy: admin._id,
            }))
        );

        let res = await get(app, VENUES, token);
        const { items, pagination } = res.json().data;
        t.equal(pagination.total, 2, 'header count');
        t.same(items.map((v) => [v.name, v.eventCount, v.status]), [['Jio World Garden', 0, 'active'], ['Phoenix Marketcity', 2, 'active']]);

        res = await get(app, `${VENUES}?city=pune`, token);
        t.same(res.json().data.items.map((v) => v.name), ['Phoenix Marketcity']);

        res = await get(app, `${VENUES}/cities`, token);
        t.same(res.json().data.cities, ['Mumbai', 'Pune']);
    });

    await t.test('Save venue (partial update)', async (t) => {
        const res = await send(app, 'PUT', `${VENUES}/${venue._id}`, { capacity: 3000 }, token);
        t.equal(res.statusCode, 200);
        t.equal(res.json().data.venue.capacity, 3000);
        t.equal(res.json().data.venue.name, 'Phoenix Marketcity', 'other fields unchanged');
    });

    await t.test('Deactivate is refused while the venue has upcoming events', async (t) => {
        let res = await send(app, 'PATCH', `${VENUES}/${venue._id}/status`, { status: 'inactive' }, token);
        t.equal(res.statusCode, 409);
        t.equal(res.json().error.code, 'VENUE_HAS_UPCOMING_EVENTS');

        await Event.deleteMany({ venueId: venue._id });
        res = await send(app, 'PATCH', `${VENUES}/${venue._id}/status`, { status: 'inactive' }, token);
        t.equal(res.statusCode, 200);
        t.equal(res.json().data.venue.status, 'inactive');
        t.equal(res.json().message, 'Venue is now inactive');
    });

    await t.test('delete', async (t) => {
        let res = await send(app, 'DELETE', `${VENUES}/${venue._id}`, undefined, token);
        t.equal(res.statusCode, 200);
        res = await get(app, `${VENUES}/${venue._id}`, token);
        t.equal(res.statusCode, 404);
    });
});
