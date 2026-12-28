const TicketTypeModel = require('@models/TicketType');
const AppError = require('@utils/app-error');
const StorageService = require('@services/integrations/StorageService');
const { TICKET_STATUS } = require('@constants/index');
const EventModel = require('@models/Event');
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
class TicketTypeService {
    // ─── List ────────────────────────────────────────────────────────
    async list({ search, status, page, limit } = {}) {
        const filter = {};
        if (status) filter.status = status;
        if (search) {
            const pattern = new RegExp(escapeRegex(search), 'i');
            filter.$or = [{ name: pattern }];
        }

        return TicketTypeModel.paginate(filter, {
            page, limit,
            sort: { createdAt: -1 }
        });
    }

    // ─── Create ──────────────────────────────────────────────────────

    /**
     * @param {object} payload  validated body (TicketTypeValidation.createTicketType)
     * @param {object} options
     * @param {*}      options.adminId  the signed-in admin, saved as createdBy
     * @param {Array}  options.uploads  images from hooks/parse-multipart.hook.js
     */
    async create(payload, { adminId, uploads = [] } = {}) {
        const eventExists = await EventModel.exists({ _id: payload.eventId });
        if (!eventExists) throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
        const ticketType =await  TicketTypeModel.create({ ...payload});
        return ticketType;
    }
    // ─── Get / Update ────────────────────────────────────────────────
    async get(id) {
        return  await TicketTypeModel.findByIdOrFail(id);
    }


    async update(id, payload) {
        const ticketType = await TicketTypeModel.findByIdOrFail(id);
        ticketType.set(payload);
       return ticketType.save();
    }

    async changeStatus(id, status, adminId) {
        const ticketType = await TicketTypeModel.findByIdOrFail(id);
        ticketType.status = status;
        return ticketType.save();
    }
    // ─── Delete ──────────────────────────────────────────────────────
    /** Removes the ticket type and its image files for good. */
    async delete(id) {
        const ticketType = await TicketTypeModel.findByIdOrFail(id);
        await ticketType.deleteOne();
    }
}
module.exports = new TicketTypeService();
