// src/validations/CategoryValidation.js
// Route schemas for the admin category APIs (/api/v1/admin/_oa/categories).

const V = require('@providers/ajvProvider');
const { CATEGORY_STATUS } = require('@constants/index');
const { SLUG_PATTERN } = require('@utils/slug');

const OBJECT_ID = '^[a-fA-F0-9]{24}$';
const STATUSES = Object.values(CATEGORY_STATUS);

const categoryParams = V.schema({
  id: V.string().pattern(OBJECT_ID).label('Category ID').message({ pattern: 'Category ID is not valid' }).required(),
});

const statusField = () => V.string().transform(['trim', 'toLowerCase']).enum(STATUSES).label('Status');

// Fields shared by create and update
const categoryFields = () => ({
  name: V.string().trim().min(2).max(100).label('Category Name'),
  // Optional: made from the name when not sent ("Music & Concerts" → music-and-concerts)
  slug: V.string().trim().lowercase().max(120).pattern(SLUG_PATTERN).label('Slug')
    .message({ pattern: 'Slug may contain only lowercase letters, numbers and dashes, e.g. music-and-concerts' }),
  description: V.string().trim().max(1000).label('Category Description'),
  image: V.url().trim().max(500).label('Image URL'),
  status: statusField(),
  sortOrder: V.integer().min(0).max(100000).label('Sort Order'),
});

module.exports = {
  /** GET /categories?search=&status=&page=1&limit=20 */
  listCategories: {
    querystring: V.schema({
      search: V.string().trim().max(100).label('Search'),
      status: statusField(),
      page: V.integer().min(1).label('Page'),
      limit: V.integer().min(1).max(100).label('Limit'),
    }),
  },

  /** POST /categories */
  createCategory: {
    body: V.schema({
      ...categoryFields(),
      name: categoryFields().name.required(),
      description: categoryFields().description.required(),
    }),
  },

  /** GET · DELETE /categories/:id */
  categoryId: { params: categoryParams },

  /** PUT /categories/:id: send only the fields to change */
  updateCategory: {
    params: categoryParams,
    body: V.schema(categoryFields()),
  },

  /** PATCH /categories/:id/status */
  changeStatus: {
    params: categoryParams,
    body: V.schema({
      status: statusField().required(),
    }),
  },
};
