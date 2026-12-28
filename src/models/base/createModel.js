const mongoose = require('mongoose');

// Deletes a field, which may be nested ("role.permissions"); missing parts are ignored
const deletePath = (obj, path) => {
    const parts = path.split('.');
    const last = parts.pop();
    const parent = parts.reduce((o, key) => (o && typeof o === 'object' ? o[key] : undefined), obj);
    if (parent && typeof parent === 'object') delete parent[last];
};

// Queries that skip soft-deleted documents unless called with { withDeleted: true }
const SOFT_DELETE_QUERIES = ['find', 'findOne', 'findOneAndUpdate', 'countDocuments', 'updateOne', 'updateMany'];

/**
 * Builds a schema with the settings every model shares:
 *  - createdAt / updatedAt (timestamps)
 *  - toJSON without __v and without the fields listed in `hidden`
 *  - optional soft delete: a `deletedAt` field, and normal queries leave out
 *    deleted documents. Pass { withDeleted: true } as a query option to include them:
 *      Event.find().setOptions({ withDeleted: true })
 *    (Aggregation pipelines are not filtered; add { deletedAt: null } yourself.)
 *
 * @param {object} definition  the fields, as for new mongoose.Schema()
 * @param {object} [options]
 * @param {string[]} [options.hidden]     fields never sent in API responses, e.g. ['password'];
 *                    nested paths work for populated fields, e.g. ['role.permissions']
 * @param {boolean}  [options.softDelete] add deletedAt and hide deleted documents
 * @param {string[]} [options.jsonVirtuals] computed values (getters) to include in API
 *                    responses, e.g. ['isSuperAdmin']
 *  Any other option is passed to mongoose.Schema.
 */
const createSchema = (definition, { hidden = [], softDelete = false, jsonVirtuals = [], ...schemaOptions } = {}) => {
    const schema = new mongoose.Schema(
        softDelete ? { ...definition, deletedAt: { type: Date, default: null, index: true } } : definition,
        { timestamps: true, ...schemaOptions }
    );

    // Field order of every API response:
    //   _id, the fields in the order the model defines them, createdAt, updatedAt, computed values
    // (Mongoose's own order puts _id wherever it was generated, e.g. after the defaults.)
    const fieldOrder = ['_id', ...Object.keys(schema.obj).filter((key) => key !== '_id'), 'createdAt', 'updatedAt'];

    schema.set('toJSON', {
        versionKey: false,
        transform: (doc, ret) => {
            // Read computed values from the document before hidden fields are removed
            const computed = Object.fromEntries(jsonVirtuals.map((name) => [name, doc[name]]));
            for (const field of hidden) deletePath(ret, field);

            const ordered = {};
            for (const key of fieldOrder) if (key in ret) ordered[key] = ret[key];
            for (const key of Object.keys(ret)) if (!(key in ordered)) ordered[key] = ret[key]; // anything else
            return Object.assign(ordered, computed);
        },
    });

    if (softDelete) {
        schema.pre(SOFT_DELETE_QUERIES, function excludeDeleted() {
            if (this.getOptions().withDeleted) return;
            if ('deletedAt' in this.getFilter()) return; // the query asks about deletedAt itself
            this.where({ deletedAt: null });
        });
    }

    return schema;
};

/**
 * Registers the model, adding the methods of ModelClass (and of the classes it
 * extends, such as BaseModel). Safe to call twice with the same name.
 */
const createModel = (name, schema, ModelClass) => {
    if (mongoose.models[name]) return mongoose.models[name];
    if (ModelClass) schema.loadClass(ModelClass);
    return mongoose.model(name, schema);
};

module.exports = { createSchema, createModel };
