const TicketTypeController = require('@controllers/admin/TicketTypeController');
const TicketTypeValidation = require('@validations/TicketTypeValidation');
const authorize = require('@hooks/authorize-permission.hook');
const { PERMISSIONS } = require('@constants/permissions');
const parseMultipart = require('@hooks/parse-multipart.hook');

// Mounted at /api/v1/admin/_oa/events (admin token checked in admin/private/index.js).
// Paths here are relative to that prefix: '/' is /events, '/:id' is /events/:id.
// Create and update take JSON, or form-data with image files in the `images` field.
module.exports = async (fastify) => {
    const can = (permission) => ({ onRequest: [authorize(permission)] });
    fastify.get('/', { ...can(PERMISSIONS.TICKET_TYPES_VIEW), schema: TicketTypeValidation.listTicketTypes }, TicketTypeController.listTicketTypes);
    fastify.post('/', { ...can(PERMISSIONS.TICKET_TYPES_CREATE), schema: TicketTypeValidation.createTicketType }, TicketTypeController.createTicketType);
    fastify.get('/:id', { ...can(PERMISSIONS.TICKET_TYPES_VIEW), schema: TicketTypeValidation.ticketTypeId }, TicketTypeController.getTicketType);
    fastify.put('/:id', { ...can(PERMISSIONS.TICKET_TYPES_UPDATE),schema: TicketTypeValidation.updateTicketType }, TicketTypeController.updateTicketType);
    fastify.delete('/:id', { ...can(PERMISSIONS.TICKET_TYPES_DELETE), schema: TicketTypeValidation.ticketTypeId }, TicketTypeController.deleteTicketType);
};
