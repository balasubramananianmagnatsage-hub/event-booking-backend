const UserService = require('@services/UserService');
const { success } = require('@utils/api-response');

const listUsers = async (request, reply) => {
  const data = await UserService.list(request.query);
  return success(reply, { message: 'Users fetched successfully', data });
};

const getUser = async (request, reply) => {
  const user = await UserService.get(request.params.id);
  return success(reply, { message: 'User fetched successfully', data: { user } });
};

const changeStatus = async (request, reply) => {
  const user = await UserService.changeStatus(request.params.id, request.body.status, request.admin._id);
  return success(reply, { message: `User is now ${user.status}`, data: { user } });
};

const deleteUser = async (request, reply) => {
  await UserService.delete(request.params.id);
  return success(reply, { message: 'User deleted successfully' });
};

module.exports = { listUsers, getUser, changeStatus, deleteUser };
