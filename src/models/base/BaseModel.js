const mongoose = require('mongoose');
const AppError = require('../../utils/app-error');

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/**
 * Operations shared by every model. A model gets them by extending this class:
 *
 *   class UserModel extends BaseModel {
 *       static findByEmail(email) { return this.findOne({ email }); }
 *   }
 *   module.exports = createModel('User', userSchema, UserModel);
 *
 *   await User.findByIdOrFail(id);       // from BaseModel
 *   await User.paginate({ status: 'active' }, { page: 2 });
 *   await User.findByEmail('a@b.com');   // from UserModel
 *
 * Static methods are called on the model (User.paginate), instance methods on a
 * document (user.softDelete()). Inside a static, `this` is the model.
 */
class BaseModel {
    // ---- Errors -------------------------------------------------------------

    // 404 AppError named after the model, e.g. "Event not found" / EVENT_NOT_FOUND
    static notFoundError() {
        const code = `${this.modelName.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()}_NOT_FOUND`;
        return AppError.notFound(`${this.modelName} not found`, code);
    }

    // ---- Read ---------------------------------------------------------------

    // Applies { select, populate, lean, withDeleted } to a query
    static applyQueryOptions(query, { select, populate, lean = false, withDeleted = false } = {}) {
        if (select) query.select(select);
        if (populate) query.populate(populate);
        if (withDeleted) query.setOptions({ withDeleted: true });
        if (lean) query.lean();
        return query;
    }

    // Returns the document or throws 404. An invalid id also gives 404, not a 500.
    static async findByIdOrFail(id, options = {}) {
        if (!mongoose.isValidObjectId(id)) throw this.notFoundError();
        const doc = await this.applyQueryOptions(this.findById(id), options);
        if (!doc) throw this.notFoundError();
        return doc;
    }

    static async findOneOrFail(filter, options = {}) {
        const doc = await this.applyQueryOptions(this.findOne(filter), options);
        if (!doc) throw this.notFoundError();
        return doc;
    }

    // true or false, instead of exists()'s { _id } or null
    static async existsBy(filter) {
        return Boolean(await this.exists(filter));
    }

    /**
     * One page of results with its pagination info.
     * page and limit may come straight from the query string; limit is capped at 100.
     * Returns plain objects (lean) unless lean: false is passed.
     *
     *   const { items, pagination } = await Event.paginate({ status: 'published' }, {
     *       page: request.query.page, limit: request.query.limit, sort: { startsAt: 1 },
     *   });
     */
    static async paginate(filter = {}, options = {}) {
        const page = Math.max(parseInt(options.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(options.limit, 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);
        const { sort = { createdAt: -1 }, select, populate, lean = true, withDeleted = false } = options;

        const query = this.find(filter).sort(sort).skip((page - 1) * limit).limit(limit);
        const countQuery = this.countDocuments(filter);
        if (withDeleted) countQuery.setOptions({ withDeleted: true });

        const [items, total] = await Promise.all([
            this.applyQueryOptions(query, { select, populate, lean, withDeleted }),
            countQuery,
        ]);

        const totalPages = Math.ceil(total / limit);
        return {
            items,
            pagination: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
        };
    }

    // ---- Write --------------------------------------------------------------

    // Updates and returns the new document, running schema validators; 404 if missing
    static async updateByIdOrFail(id, update, options = {}) {
        if (!mongoose.isValidObjectId(id)) throw this.notFoundError();
        const query = this.findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true });
        const doc = await this.applyQueryOptions(query, options);
        if (!doc) throw this.notFoundError();
        return doc;
    }

    // Removes the document for good and returns it; 404 if missing
    static async deleteByIdOrFail(id) {
        if (!mongoose.isValidObjectId(id)) throw this.notFoundError();
        const doc = await this.findByIdAndDelete(id);
        if (!doc) throw this.notFoundError();
        return doc;
    }

    // ---- Soft delete (models created with createSchema(..., { softDelete: true })) ----

    static assertSoftDelete() {
        if (!this.schema.path('deletedAt')) {
            throw new Error(`${this.modelName} does not use soft delete. Create its schema with { softDelete: true }`);
        }
    }

    // Hides the document from normal queries; it can be restored
    static async softDeleteById(id) {
        this.assertSoftDelete();
        return this.updateByIdOrFail(id, { deletedAt: new Date() });
    }

    static async restoreById(id) {
        this.assertSoftDelete();
        return this.updateByIdOrFail(id, { deletedAt: null }, { withDeleted: true });
    }

    softDelete() {
        this.constructor.assertSoftDelete();
        this.deletedAt = new Date();
        return this.save();
    }

    restore() {
        this.constructor.assertSoftDelete();
        this.deletedAt = null;
        return this.save();
    }

    get isDeleted() {
        return Boolean(this.deletedAt);
    }
}

module.exports = BaseModel;
