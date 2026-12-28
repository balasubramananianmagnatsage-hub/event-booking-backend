const VenueController = require('@controllers/admin/VenueController');
const VenueValidation = require('@validations/VenueValidation');
const authorize = require('@hooks/authorize-permission.hook');
const { PERMISSIONS } = require('@constants/permissions');

// Mounted at /api/v1/admin/_oa/venues (admin token checked in admin/private/index.js).
// Paths here are relative to that prefix: '/' is /venues, '/:id' is /venues/:id.
module.exports = async (fastify) => {
    const can = (permission) => ({ onRequest: [authorize(permission)] });
    fastify.get('/', { ...can(PERMISSIONS.VENUES_VIEW), schema: VenueValidation.listVenues }, VenueController.listVenues);
    fastify.get('/cities', can(PERMISSIONS.VENUES_VIEW), VenueController.listCities); // "All cities" dropdown
    fastify.post('/', { ...can(PERMISSIONS.VENUES_CREATE), schema: VenueValidation.createVenue }, VenueController.createVenue);
    fastify.get('/:id', { ...can(PERMISSIONS.VENUES_VIEW), schema: VenueValidation.venueId }, VenueController.getVenue);
    fastify.put('/:id', { ...can(PERMISSIONS.VENUES_UPDATE), schema: VenueValidation.updateVenue }, VenueController.updateVenue);
    fastify.put('/change-status/:id', { ...can(PERMISSIONS.VENUES_UPDATE), schema: VenueValidation.changeStatus }, VenueController.changeStatus);
    fastify.delete('/:id', { ...can(PERMISSIONS.VENUES_DELETE), schema: VenueValidation.venueId }, VenueController.deleteVenue);
};
