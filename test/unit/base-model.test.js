const { test } = require('tap');
const db = require('../helpers/db');
const { BaseModel, createSchema, createModel } = require('../../src/models/base');

// A throwaway model that extends BaseModel, as every real model does
const widgetSchema = createSchema(
    {
        name: { type: String, required: true },
        price: { type: Number, min: 0 },
        secret: { type: String },
    },
    { hidden: ['secret'], softDelete: true }
);

class WidgetModel extends BaseModel {
    static findByName(name) {
        return this.findOne({ name });
    }
}

const Widget = createModel('TestWidget', widgetSchema, WidgetModel);

test('BaseModel', async (t) => {
    await db.connect('event_booking_test_base_model');
    t.teardown(() => db.disconnect());

    const widgets = await Widget.insertMany(
        Array.from({ length: 25 }, (_, i) => ({ name: `w${i}`, price: i, secret: 's' }))
    );

    await t.test('subclass and base methods are both available', async (t) => {
        t.equal((await Widget.findByName('w3')).price, 3);
        t.equal(await Widget.existsBy({ name: 'w3' }), true);
        t.equal(await Widget.existsBy({ name: 'nope' }), false);
    });

    await t.test('toJSON hides fields and __v', async (t) => {
        const json = (await Widget.findByName('w1')).toJSON();
        t.notOk('secret' in json);
        t.notOk('__v' in json);
        t.ok(json.createdAt, 'timestamps are on');
    });

    await t.test('findByIdOrFail', async (t) => {
        const found = await Widget.findByIdOrFail(widgets[0]._id);
        t.equal(found.name, 'w0');

        await t.rejects(Widget.findByIdOrFail('not-an-id'), { statusCode: 404, code: 'TEST_WIDGET_NOT_FOUND' });
        await t.rejects(Widget.findByIdOrFail('64b000000000000000000000'), { statusCode: 404 });
    });

    await t.test('paginate', async (t) => {
        const { items, pagination } = await Widget.paginate({}, { page: '2', limit: '10', sort: { price: 1 } });
        t.same(items.map((w) => w.price), [10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
        t.same(pagination, { page: 2, limit: 10, total: 25, totalPages: 3, hasNextPage: true, hasPrevPage: true });

        const capped = await Widget.paginate({}, { limit: 5000 });
        t.equal(capped.pagination.limit, 100, 'limit is capped');
    });

    await t.test('updateByIdOrFail runs validators', async (t) => {
        const updated = await Widget.updateByIdOrFail(widgets[1]._id, { price: 99 });
        t.equal(updated.price, 99);

        await t.rejects(Widget.updateByIdOrFail(widgets[1]._id, { price: -5 }), { name: 'ValidationError' });
    });

    await t.test('soft delete hides documents until restored', async (t) => {
        await Widget.softDeleteById(widgets[2]._id);

        t.equal(await Widget.findById(widgets[2]._id), null, 'hidden from findById');
        t.equal(await Widget.countDocuments(), 24, 'hidden from counts');
        t.equal((await Widget.paginate()).pagination.total, 24, 'hidden from paginate');

        const deleted = await Widget.findById(widgets[2]._id).setOptions({ withDeleted: true });
        t.ok(deleted.isDeleted, 'still there withDeleted');

        await Widget.restoreById(widgets[2]._id);
        t.ok(await Widget.findById(widgets[2]._id), 'back after restore');

        const doc = await Widget.findByName('w4');
        await doc.softDelete();
        t.equal(await Widget.findByName('w4'), null, 'instance softDelete works');
    });

    await t.test('deleteByIdOrFail removes for good', async (t) => {
        await Widget.deleteByIdOrFail(widgets[5]._id);
        t.equal(await Widget.findById(widgets[5]._id).setOptions({ withDeleted: true }), null);
        await t.rejects(Widget.deleteByIdOrFail(widgets[5]._id), { statusCode: 404 });
    });
});
