const { createModel } = require('./base');
const { buildRefreshTokenSchema, RefreshTokenModel } = require('./RefreshToken');

module.exports = createModel('AdminRefreshToken', buildRefreshTokenSchema('Admin'), RefreshTokenModel);
