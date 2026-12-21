// Mounted at /api/v1. The URL prefix says who may call a route:
//
//   /_o              public   no token needed               routes/v1/public
//   /_oa             private  customer access token needed  routes/v1/private
//   /admin/_o        public   no token needed (admin login)  routes/v1/admin/public
//   /admin/_oa       private  admin access token needed     routes/v1/admin/private
//
// Private folders check the token once, in their index.js, for every route inside
// them. Put a new route in the folder that matches who may call it.
module.exports = async (fastify) => {
    fastify.register(require('./public'), { prefix: '/_o' });
    fastify.register(require('./private'), { prefix: '/_oa' });
    fastify.register(require('./admin'), { prefix: '/admin' });
};
