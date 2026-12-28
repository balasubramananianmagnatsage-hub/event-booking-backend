// src/validations/EventValidation.js
// Route schemas for the admin event APIs (/api/v1/admin/_oa/events).
// Create and update accept JSON or form-data; with form-data, images are sent as
// files in the `images` field (read by hooks/parse-multipart.hook.js, not validated here).

const V = require('@providers/ajvProvider');
const { EVENT_STATUS, EVENT_TYPE } = require('@constants/index');
const { SLUG_PATTERN } = require('@utils/slug');

const OBJECT_ID = '^[a-fA-F0-9]{24}$';
const FILE_NAME = '^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$';
const STATUSES = Object.values(EVENT_STATUS);

const eventParams = V.schema({
    id: V.string().pattern(OBJECT_ID).label('Event ID').message({ pattern: 'Event ID is not valid' }).required(),
});

const statusField = () => V.string().transform(['trim', 'toLowerCase']).enum(STATUSES).label('Status');

const idField = (label) => V.string().trim().pattern(OBJECT_ID).label(label).message({ pattern: `${label} is not valid` });

// ISO date-time with a time zone, e.g. 2027-02-14T18:30:00.000Z or 2027-02-15T00:00:00+05:30
const dateTimeField = (label) => V.string().trim().format('date-time').label(label)
    .message({ format: `${label} must be a date and time, e.g. 2027-02-14T18:30:00Z` });

// Fields shared by create and update. Rules that depend on other fields
// (venue for offline events, date order) are checked by the model.
const eventFields = () => ({
    title: V.string().trim().min(3).max(200).label('Event Title'),
    // Optional: made from the title when not sent ("Rock Night 2027" → rock-night-2027)
    slug: V.string().trim().lowercase().max(220).pattern(SLUG_PATTERN).label('Slug')
        .message({ pattern: 'Slug may contain only lowercase letters, numbers and dashes, e.g. rock-night-2027' }),
    description: V.string().trim().max(20000).label('Event Description'),
    categoryId: idField('Category ID'),
    organizerId: idField('Organizer ID'),
    eventType: V.string().transform(['trim', 'toLowerCase']).enum(Object.values(EVENT_TYPE)).label('Event Type'),
    venueId: idField('Venue ID'), // required when eventType is offline
    startsAt: dateTimeField('Start Date'),
    endsAt: dateTimeField('End Date'),
    registrationOpensAt: dateTimeField('Registration Opens At'),
    registrationClosesAt: dateTimeField('Registration Closes At'),
    maxCapacity: V.integer().min(1).max(1000000).label('Maximum Capacity'),
});

module.exports = {
    /** GET /events?search=&status=&page=1&limit=20 */
    listEvents: {
        querystring: V.schema({
            search: V.string().trim().max(100).label('Search'),
            status: statusField(),
            page: V.integer().min(1).label('Page'),
            limit: V.integer().min(1).max(100).label('Limit'),
        }),
    },

    /** POST /events (JSON, or form-data with image files in `images`) */
    createEvent: {
        body: V.schema({
            ...eventFields(),
            title: eventFields().title.required(),
            description: eventFields().description.required(),
            categoryId: eventFields().categoryId.required(),
            startsAt: eventFields().startsAt.required(),
            endsAt: eventFields().endsAt.required(),
            registrationOpensAt: eventFields().registrationOpensAt.required(),
            registrationClosesAt: eventFields().registrationClosesAt.required(),
            maxCapacity: eventFields().maxCapacity.required(),
        }),
    },

    /** GET · DELETE /events/:id */
    eventId: { params: eventParams },

    /**
     * PUT /events/:id: send only the fields to change.
     * New files in `images` are added to the event; names in `removeImages` are removed and deleted.
     */
    updateEvent: {
        params: eventParams,
        body: V.schema({
            ...eventFields(),
            removeImages: V.array().items(V.string().pattern(FILE_NAME)).maxItems(50).label('Remove Images'),
        }),
    },

    /** PUT /events/:id/status */
    changeStatus: {
        params: eventParams,
        body: V.schema({
            status: statusField().required(),
        }),
    },
};
