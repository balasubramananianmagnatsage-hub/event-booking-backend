const CategoryService = require('@services/CategoryService');
const { success } = require('@utils/api-response');

const listCategories = async (request, reply) => {
  const data = await CategoryService.list(request.query);
  return success(reply, { message: 'Categories fetched successfully', data });
};

const createCategory = async (request, reply) => {
  const category = await CategoryService.create(request.body);
  return success(reply, { statusCode: 201, message: 'Category created successfully', data: { category } });
};

const getCategory = async (request, reply) => {
  const category = await CategoryService.get(request.params.id);
  return success(reply, { message: 'Category fetched successfully', data: { category } });
};

const updateCategory = async (request, reply) => {
  const category = await CategoryService.update(request.params.id, request.body);
  return success(reply, { message: 'Category updated successfully', data: { category } });
};

const changeStatus = async (request, reply) => {
  const category = await CategoryService.changeStatus(request.params.id, request.body.status);
  return success(reply, { message: `Category is now ${category.status}`, data: { category } });
};

const deleteCategory = async (request, reply) => {
  await CategoryService.delete(request.params.id);
  return success(reply, { message: 'Category deleted successfully' });
};

module.exports = { listCategories, createCategory, getCategory, updateCategory, changeStatus, deleteCategory };
