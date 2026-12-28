const VenueService = require('@services/VenueService');
const { success } = require('@utils/api-response');

const listVenues = async (request, reply) => {
    const data = await VenueService.list(request.query);
    return success(reply, { message: 'Venues fetched successfully', data });
};

const listCities = async (request, reply) => {
    const cities = await VenueService.cities();
    return success(reply, { message: 'Cities fetched successfully', data: { cities } });
};

const createVenue = async (request, reply) => {
    const venue = await VenueService.create(request.body, request.admin._id);
    return success(reply, { statusCode: 201, message: 'Venue created successfully', data: { venue } });
};

const getVenue = async (request, reply) => {
    const venue = await VenueService.get(request.params.id);
    return success(reply, { message: 'Venue fetched successfully', data: { venue } });
};

const updateVenue = async (request, reply) => {
    const venue = await VenueService.update(request.params.id, request.body);
    return success(reply, { message: 'Venue updated successfully', data: { venue } });
};

const changeStatus = async (request, reply) => {
    const venue = await VenueService.changeStatus(request.params.id, request.body.status);
    return success(reply, { message: `Venue is now ${venue.status}`, data: { venue } });
};

const deleteVenue = async (request, reply) => {
    await VenueService.delete(request.params.id);
    return success(reply, { message: 'Venue deleted successfully' });
};

module.exports = { listVenues, listCities, createVenue, getVenue, updateVenue, changeStatus, deleteVenue };
