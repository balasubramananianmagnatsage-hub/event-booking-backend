// src/validations/EventValidation.js
// Route schemas for the admin event APIs (/api/v1/admin/_oa/events).
// Create and update accept JSON or form-data; with form-data, images are sent as
// files in the `images` field (read by hooks/parse-multipart.hook.js, not validated here).

const V = require('@providers/ajvProvider');
const { TICKET_STATUS } = require('@constants/index');

const OBJECT_ID = '^[a-fA-F0-9]{24}$';
const STATUSES = Object.values(TICKET_STATUS);

const ticketParams = V.schema({
    id: V.string().pattern(OBJECT_ID).label('Ticket ID').message({ pattern: 'Ticket ID is not valid' }).required(),
});

const statusField = () => V.string().transform(['trim', 'toLowerCase']).enum(STATUSES).label('Status');

const idField = (label) => V.string().trim().pattern(OBJECT_ID).label(label).message({ pattern: `${label} is not valid` });


const ticketFields = () => ({
    name: V.string().trim().min(3).max(200).label('Ticket Name'),
    // Optional: made from the name when not sent ("Rock Night 2027" → rock-night-2027)
    price: V.string().trim().lowercase().min(1).label('Ticket Price'),
    description: V.string().trim().max(20000).label('Ticket Description'),
    totalQuantity: V.integer().min(1).label('Total Quantity'),
    minPerbooking: V.integer().min(1).label('Minimum Per Booking'),
    maxPerbooking: V.integer().min(1).label('Maximum Per Booking'),
    salesDate: V.string().trim().format('date-time').label('Sales Date')
        .message({ format: `Sales Date must be a date and time, e.g. 2027-02-14T18:30:00Z` }),
    salesEndDate: V.string().trim().format('date-time').label('Sales End Date')
        .message({ format: `Sales End Date must be a date and time, e.g. 2027-02-14T18:30:00Z` }),

});

module.exports = {
    /** GET /events?search=&status=&page=1&limit=20 */
    listTicket: {
        querystring: V.schema({
            search: V.string().trim().max(100).label('Search'),
            status: statusField(),
            page: V.integer().min(1).label('Page'),
            limit: V.integer().min(1).max(100).label('Limit'),
        }),
    },

    /** POST /events (JSON, or form-data with image files in `images`) */
    createTicket: {
        body: V.schema({
            ...ticketFields(),
            name: ticketFields().name.required(),
            price: ticketFields().price.required(),
            description: ticketFields().description.required(),
            totalQuantity: ticketFields().totalQuantity.required(),
            minPerbooking: ticketFields().minPerbooking.required(),
            maxPerbooking: ticketFields().maxPerbooking.required(),
            salesDate: ticketFields().salesDate.required(),
            salesEndDate: ticketFields().salesEndDate.required(),
        }),
    },

    /** GET · DELETE /events/:id */
    ticketId: { params: ticketParams },

    /**
     * PUT /events/:id: send only the fields to change.
     * New files in `images` are added to the event; names in `removeImages` are removed and deleted.
     */
    updateTicket: {
        params: ticketParams,
        body: V.schema({
            ...ticketFields(),
        }),
    },

    /** PUT /events/:id/status */
    changeStatus: {
        params: ticketParams,
        body: V.schema({
            status: statusField().required(),
        }),
    },
};
