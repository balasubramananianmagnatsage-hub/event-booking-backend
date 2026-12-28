const CategoryModel = require('@models/Category');
const AppError = require('@utils/app-error');

// Escapes text for use inside a RegExp, so a search for "a+b" finds "a+b"
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const nameTaken = (name) =>
  new AppError(409, `A category named "${name}" already exists`, 'CATEGORY_NAME_TAKEN', [
    { field: 'name', message: `A category named "${name}" already exists` },
  ]);

const slugTaken = (slug) =>
  new AppError(409, `The slug "${slug}" is already used by another category`, 'CATEGORY_SLUG_TAKEN', [
    { field: 'slug', message: `The slug "${slug}" is already used by another category` },
  ]);

class CategoryService {
  // ─── List ────────────────────────────────────────────────────────

  /** Admin list: newest first by display order, with optional search and status filter. */
  async list({ search, status, page, limit } = {}) {
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: pattern }, { slug: pattern }];
    }

    return CategoryModel.paginate(filter, { page, limit, sort: { sortOrder: 1, name: 1 } });
  }

  // ─── Create ──────────────────────────────────────────────────────

  async create(payload) {
    if (await CategoryModel.isNameTaken(payload.name)) throw nameTaken(payload.name);

    let { slug } = payload;
    if (slug) {
      if (await CategoryModel.isSlugTaken(slug)) throw slugTaken(slug);
    } else {
      slug = await CategoryModel.uniqueSlugFor(payload.name);
    }

    return CategoryModel.create({ ...payload, slug });
  }

  // ─── Get / Update ────────────────────────────────────────────────

  async get(id) {
    return CategoryModel.findByIdOrFail(id);
  }

  /** Changes only the fields sent. The slug stays the same when the name changes, so links keep working. */
  async update(id, payload) {
    const category = await CategoryModel.findByIdOrFail(id);

    if (payload.name && (await CategoryModel.isNameTaken(payload.name, id))) throw nameTaken(payload.name);
    if (payload.slug && (await CategoryModel.isSlugTaken(payload.slug, id))) throw slugTaken(payload.slug);

    category.set(payload);
    return category.save();
  }

  async changeStatus(id, status) {
    const category = await CategoryModel.findByIdOrFail(id);
    category.status = status;
    return category.save();
  }

  // ─── Delete ──────────────────────────────────────────────────────

  /** Removes the category from the database for good. */
  async delete(id) {
    // TODO: once the Event module exists, refuse (409) while events still use this category
    await CategoryModel.deleteByIdOrFail(id);
  }
}

module.exports = new CategoryService();
