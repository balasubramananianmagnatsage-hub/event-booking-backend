const mongoose = require('mongoose');
const { buildRefreshTokenSchema } = require('./RefreshToken');

module.exports =
    mongoose.models.AdminRefreshToken ||
    mongoose.model('AdminRefreshToken', buildRefreshTokenSchema('Admin'));
