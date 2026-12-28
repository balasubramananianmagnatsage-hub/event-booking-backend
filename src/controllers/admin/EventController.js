const EventService = require('@services/EventService');
const { success } = require('@utils/api-response');

const listEvents = async (request, reply) => {
  const data = await EventService.list(request.query);
  return success(reply, { message: 'Events fetched successfully', data });
};

// Accepts JSON or form-data; request.uploads holds the image files (hooks/parse-multipart.hook.js)
const createEvent = async (request, reply) => {
  const event = await EventService.create(request.body, { adminId: request.admin._id, uploads: request.uploads });
  return success(reply, { statusCode: 201, message: 'Event created successfully', data: { event } });
};

const getEvent = async (request, reply) => {
  const event = await EventService.get(request.params.id);
  return success(reply, { message: 'Event fetched successfully', data: { event } });
};

const populateEvents = async (request, reply) => {
  const events = await EventService.populate();
  return success(reply, { message: 'Events fetched successfully', data: { events } });
};

const updateEvent = async (request, reply) => {
  const event = await EventService.update(request.params.id, request.body, { uploads: request.uploads });
  return success(reply, { message: 'Event updated successfully', data: { event } });
};

const changeStatus = async (request, reply) => {
  const event = await EventService.changeStatus(request.params.id, request.body.status, request.admin._id);
  return success(reply, { message: `Event is now ${event.status}`, data: { event } });
};

const deleteEvent = async (request, reply) => {
  await EventService.delete(request.params.id);
  return success(reply, { message: 'Event deleted successfully' });
};

module.exports = { listEvents, createEvent, getEvent, updateEvent, changeStatus, deleteEvent, populateEvents };
