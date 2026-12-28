// Mounted at /api/v1/_o: customer routes anyone can call, no token needed
module.exports = async (fastify) => {
    fastify.register(require('./authRoutes'), { prefix: '/auth' });
    fastify.register(require('./organizerOnboardingRoutes'), { prefix: '/organizer-onboarding' });
    fastify.register(require('./settingRoutes'), { prefix: '/settings' });
};
