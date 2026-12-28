const { BaseModel, createSchema, createModel } = require('./base');
const { TICKET_STATUS, TICKET_TYPE_STATUS } = require('../constants');

const integer = (label) => ({
    validator: Number.isInteger,
    message: `${label} must be a whole number`,
});

// A kind of ticket sold for an event, e.g. "General admission" or "VIP lounge"
// (requirements §3.6, collection `tickettypes`). An event has several.
//
// Stock: available = total − sold − reserved (see availableQuantity)
//  - reservedQuantity: held while a customer is in checkout (released after 10 minutes)
//  - soldQuantity:     paid tickets; raised only after a payment is verified
const ticketTypeSchema = createSchema(
    {
        eventId: { type: 'ObjectId', ref: 'Event', required: true, index: true },
        name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 }, // "VIP lounge"
        // In paise, to avoid rounding errors: ₹1,200 = 120000. 0 for a free ticket.
        price: { type: Number, required: true, min: 0, validate: integer('Price') },

        // ---- Stock ----
        totalQuantity: { type: Number, required: true, min: 1, validate: integer('Quantity') }, // QUANTITY column
        soldQuantity: { type: Number, default: 0, min: 0, validate: integer('Sold quantity') },
        reservedQuantity: { type: Number, default: 0, min: 0, validate: integer('Reserved quantity') },

        // ---- Per-booking limits (MIN / MAX column) ----
        minPurchase: { type: Number, default: 1, min: 1, validate: integer('Minimum purchase') },
        maxPurchase: { type: Number, default: 10, min: 1, validate: integer('Maximum purchase') },

        salesEndAt: { type: Date, required: true }, // SALES END column
        status: { type: String, required: true, enum: Object.values(TICKET_STATUS), default: TICKET_STATUS.ACTIVE, index: true },

        // createdAt / updatedAt are added by createSchema (timestamps)
    },
    { jsonVirtuals: ['availableQuantity', 'saleStatus'] }
);

// Ticket types of an event, in the order they were added
ticketTypeSchema.index({ eventId: 1, createdAt: 1 });
// No two ticket types of the same event share a name (case-insensitive)
ticketTypeSchema.index({ eventId: 1, name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

ticketTypeSchema.pre('validate', function checkLimits() {
    if (this.minPurchase && this.maxPurchase && this.minPurchase > this.maxPurchase) {
        this.invalidate('maxPurchase', 'Maximum purchase must be at least the minimum purchase');
    }
    // Lowering the quantity below what is already sold or held is not allowed
    if (this.totalQuantity < this.soldQuantity + this.reservedQuantity) {
        this.invalidate(
            'totalQuantity',
            `Quantity cannot be less than ${this.soldQuantity + this.reservedQuantity} (already sold or reserved)`
        );
    }
});

class TicketTypeModel extends BaseModel {
    /** Ticket types of an event; activeOnly for the customer website */
    static findByEvent(eventId, { activeOnly = false } = {}) {
        const filter = { eventId };
        if (activeOnly) filter.status = TICKET_STATUS.ACTIVE;
        return this.find(filter).sort({ createdAt: 1 });
    }

    // Tickets still for sale (added to API responses)
    get availableQuantity() {
        return Math.max(this.totalQuantity - this.soldQuantity - this.reservedQuantity, 0);
    }

    get isSoldOut() {
        return this.availableQuantity === 0;
    }

    get isFree() {
        return this.price === 0;
    }

    // Customers can buy it now: active, sales not ended, and stock left
    get isOnSale() {
        return this.saleStatus === TICKET_TYPE_STATUS.ON_SALE;
    }

    // Worked out on every read, so it can never be out of date (added to API responses).
    // A draft or inactive ticket type shows its stored status (draft / inactive);
    // an active one shows on_sale, sold_out or sales_ended.
    get saleStatus() {
        if (this.status !== TICKET_STATUS.ACTIVE) return this.status;
        if (new Date() >= this.salesEndAt) return TICKET_TYPE_STATUS.SALES_ENDED;
        if (this.isSoldOut) return TICKET_TYPE_STATUS.SOLD_OUT;
        return TICKET_TYPE_STATUS.ON_SALE;
    }
}

module.exports = createModel('TicketType', ticketTypeSchema, TicketTypeModel);
