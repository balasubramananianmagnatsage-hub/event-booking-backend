// src/validations/VenueValidation.js
// Route schemas for the admin venue APIs (/api/v1/admin/_oa/venues).
// Fields are the ones on the admin Venues screen.

const V = require('@providers/ajvProvider');
const { VENUE_STATUS } = require('@constants/index');

const OBJECT_ID = '^[a-fA-F0-9]{24}$';
const PHONE = '^\\+?[0-9][0-9 -]{5,18}[0-9]$'; // "+91 20 6677 1200"
const POSTAL_CODE = '^[A-Za-z0-9 -]{3,12}$';

const venueParams = V.schema({
    id: V.string().pattern(OBJECT_ID).label('Venue ID').message({ pattern: 'Venue ID is not valid' }).required(),
});

const statusField = () => V.string().transform(['trim', 'toLowerCase']).enum(Object.values(VENUE_STATUS)).label('Status');

// The form: Venue name, Address, City, Postal code, Latitude, Longitude, Capacity, Contact
const venueFields = () => ({
    name: V.string().trim().min(2).max(150).label('Venue Name'),
    address: V.string().trim().min(3).max(200).label('Address'),
    city: V.string().trim().min(2).max(100).label('City'),
    postalCode: V.string().trim().pattern(POSTAL_CODE).label('Postal Code')
        .message({ pattern: 'Postal Code must be 3 to 12 letters, digits, spaces or dashes' }),
    // Optional; send both or neither (checked by the model)
    latitude: V.number().min(-90).max(90).label('Latitude'),
    longitude: V.number().min(-180).max(180).label('Longitude'),
    capacity: V.integer().min(1).max(1000000).label('Capacity'),
    contactPhone: V.string().trim().pattern(PHONE).label('Contact')
        .message({ pattern: 'Contact must be a phone number, e.g. +91 20 6677 1200' }),
});

module.exports = {
    /** GET /venues?search=&city=&status=&page=1&limit=20 */
    listVenues: {
        querystring: V.schema({
            search: V.string().trim().max(100).label('Search'),
            city: V.string().trim().max(100).label('City'), // the "All cities" dropdown
            status: statusField(),
            page: V.integer().min(1).label('Page'),
            limit: V.integer().min(1).max(100).label('Limit'),
        }),
    },

    /** POST /venues */
    createVenue: {
        body: V.schema({
            ...venueFields(),
            name: venueFields().name.required(),
            address: venueFields().address.required(),
            city: venueFields().city.required(),
            postalCode: venueFields().postalCode.required(),
            capacity: venueFields().capacity.required(),
        }),
    },

    /** GET · DELETE /venues/:id */
    venueId: { params: venueParams },

    /** PUT /venues/:id (Save venue): send only the fields to change */
    updateVenue: {
        params: venueParams,
        body: V.schema(venueFields()),
    },

    /** PATCH /venues/:id/status (Deactivate / Activate) */
    changeStatus: {
        params: venueParams,
        body: V.schema({
            status: statusField().required(),
        }),
    },
};
