const OrganizerController = require('@controllers/admin/OrganizerController');
const OrganizerValidation = require('@validations/OrganizerValidation');
const authorize = require('@hooks/authorize-permission.hook');
const { PERMISSIONS } = require('@constants/permissions');

// Mounted at /api/v1/admin/_oa/organizers (admin token checked in admin/private/index.js).
// Paths here are relative to that prefix: '/' is /organizers, '/:id' is /organizers/:id.
// Reading needs organizers.view; every change needs organizers.manage.
module.exports = async (fastify) => {
    const view = { onRequest: [authorize(PERMISSIONS.ORGANIZERS_VIEW)] };
    const manage = { onRequest: [authorize(PERMISSIONS.ORGANIZERS_MANAGE)] };

    // List and cards
    fastify.get('/', { ...view, schema: OrganizerValidation.listOrganizers }, OrganizerController.listOrganizers);
    fastify.get('/summary', view, OrganizerController.summary);

    // Add: invite (they fill in their details) or create (you type them)
    fastify.post('/invite', { ...manage, schema: OrganizerValidation.inviteOrganizer }, OrganizerController.inviteOrganizer);
    fastify.post('/', { ...manage, schema: OrganizerValidation.createOrganizer }, OrganizerController.createOrganizer);

    // One organiser
    fastify.get('/:id', { ...view, schema: OrganizerValidation.organizerId }, OrganizerController.getOrganizer);
    fastify.put('/:id', { ...manage, schema: OrganizerValidation.updateOrganizer }, OrganizerController.updateOrganizer);
    fastify.delete('/:id', { ...manage, schema: OrganizerValidation.organizerId }, OrganizerController.deleteOrganizer);
    fastify.get('/:id/documents/:documentId', { ...view, schema: OrganizerValidation.documentFile }, OrganizerController.downloadDocument);

    // Verification (Review organiser screen)
    fastify.post('/:id/resend-invite', { ...manage, schema: OrganizerValidation.organizerId }, OrganizerController.resendInvite);
    fastify.post('/:id/verify', { ...manage, schema: OrganizerValidation.verifyOrganizer }, OrganizerController.verifyOrganizer);
    fastify.post('/:id/request-changes', { ...manage, schema: OrganizerValidation.requestChanges }, OrganizerController.requestChanges);
    fastify.post('/:id/reject', { ...manage, schema: OrganizerValidation.rejectOrganizer }, OrganizerController.rejectOrganizer);

    // Deactivate / Restore
    fastify.patch('/:id/status', { ...manage, schema: OrganizerValidation.changeStatus }, OrganizerController.changeStatus);
};
