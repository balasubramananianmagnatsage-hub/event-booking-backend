const EventController = require('@controllers/admin/EventController');
const EventValidation = require('@validations/EventValidation');
const authorize = require('@hooks/authorize-permission.hook');
const { PERMISSIONS } = require('@constants/permissions');
const parseMultipart = require('@hooks/parse-multipart.hook');

// Mounted at /api/v1/admin/_oa/events (admin token checked in admin/private/index.js).
// Paths here are relative to that prefix: '/' is /events, '/:id' is /events/:id.
// Create and update take JSON, or form-data with image files in the `images` field.
module.exports = async (fastify) => {
    const can = (permission) => ({ onRequest: [authorize(permission)] });
    const withImages = { preValidation: parseMultipart({ fileField: 'images' }) };

    fastify.get('/', { ...can(PERMISSIONS.EVENTS_VIEW), schema: EventValidation.listEvents }, EventController.listEvents);
    fastify.post('/', { ...can(PERMISSIONS.EVENTS_CREATE), ...withImages, schema: EventValidation.createEvent }, EventController.createEvent);
    fastify.get('/:id', { ...can(PERMISSIONS.EVENTS_VIEW), schema: EventValidation.eventId }, EventController.getEvent);
    fastify.put('/:id', { ...can(PERMISSIONS.EVENTS_UPDATE), ...withImages, schema: EventValidation.updateEvent }, EventController.updateEvent);
    fastify.put('/:id/status', { ...can(PERMISSIONS.EVENTS_UPDATE), schema: EventValidation.changeStatus }, EventController.changeStatus);
    fastify.delete('/:id', { ...can(PERMISSIONS.EVENTS_DELETE), schema: EventValidation.eventId }, EventController.deleteEvent);
    fastify.get('/populate', EventController.populateEvents);

};
