const TicketTypeService = require('@services/TicketTypeService');
const { success } = require('@utils/api-response');

const listTicketTypes = async (request, reply) => {
  const data = await TicketTypeService.list(request.query);
  return success(reply, { message: 'Ticket types fetched successfully', data });
};

// Accepts JSON or form-data; request.uploads holds the image files (hooks/parse-multipart.hook.js)
const createTicketType = async (request, reply) => {
  const ticketType = await TicketTypeService.create(request.body, { adminId: request.admin._id, uploads: request.uploads });
  return success(reply, { statusCode: 201, message: 'Ticket type created successfully', data: { ticketType } });
};

const getTicketType = async (request, reply) => {
  const ticketType = await TicketTypeService.get(request.params.id);
  return success(reply, { message: 'Ticket type fetched successfully', data: { ticketType } });
};

const updateTicketType = async (request, reply) => {
  const ticketType = await TicketTypeService.update(request.params.id, request.body, { uploads: request.uploads });
  return success(reply, { message: 'Ticket type updated successfully', data: { ticketType } });
};

const changeStatus = async (request, reply) => {
  const ticketType = await TicketTypeService.changeStatus(request.params.id, request.body.status, request.admin._id);
  return success(reply, { message: `Ticket type is now ${ticketType.status}`, data: { ticketType } });
};

const deleteTicketType = async (request, reply) => {
  await TicketTypeService.delete(request.params.id);
  return success(reply, { message: 'Ticket type deleted successfully' });
};

module.exports = { listTicketTypes, createTicketType, getTicketType, updateTicketType, changeStatus, deleteTicketType };
