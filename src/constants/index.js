const USER_STATUS = Object.freeze({
    ACTIVE: 'active',
    INACTIVE: 'inactive', // deactivated by the customer
    BLOCKED: 'blocked', // blocked by an admin
});

const ADMIN_STATUS = Object.freeze({
    ACTIVE: 'active',
    INACTIVE: 'inactive',
});

const AUTH_PROVIDER = Object.freeze({
    LOCAL: 'local',
    GOOGLE: 'google',
});

// Date formats an admin can pick in Settings. The key is what is stored and sent to
// the frontend (dayjs / moment tokens); `example` is how 25 December 2026 looks.
const DATE_FORMATS = Object.freeze({
    'DD/MM/YYYY': { example: '25/12/2026' },
    'MM/DD/YYYY': { example: '12/25/2026' },
    'YYYY-MM-DD': { example: '2026-12-25' },
    'DD-MM-YYYY': { example: '25-12-2026' },
    'DD MMM YYYY': { example: '25 Dec 2026' },
    'MMM DD, YYYY': { example: 'Dec 25, 2026' },
});

// Currencies an admin can pick in Settings (ISO 4217). Amounts are stored in the
// smallest unit (paise, cents), so changing it does NOT convert existing prices.
const CURRENCIES = Object.freeze({
    INR: { symbol: '₹', name: 'Indian Rupee' },
    USD: { symbol: '$', name: 'US Dollar' },
    EUR: { symbol: '€', name: 'Euro' },
    GBP: { symbol: '£', name: 'British Pound' },
    AED: { symbol: 'AED', name: 'UAE Dirham' },
    SGD: { symbol: 'S$', name: 'Singapore Dollar' },
});

const COUPON_STATUS = Object.freeze({
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    EXPIRED: 'expired',
});

const COUPON_DISCOUNT_TYPE = Object.freeze({
    PERCENTAGE: 'percentage',
    FIXED: 'fixed',
});
// Set by an admin and stored on the ticket type
const TICKET_STATUS = Object.freeze({
    ACTIVE: 'active', // shown on the website
    INACTIVE: 'inactive', // hidden from the website, still visible in the admin panel
});
const OTP_PURPOSE = Object.freeze({
    EMAIL_VERIFICATION: 'email_verification',
    PASSWORD_RESET: 'password_reset',
    ADMIN_PASSWORD_RESET: 'admin_password_reset',
});

// Value of the `role` claim in access tokens
const TOKEN_ROLE = Object.freeze({
    CUSTOMER: 'customer',
    ADMIN: 'admin',
});

const CATEGORY_STATUS = Object.freeze({
    ACTIVE: 'active', // shown on the website
    INACTIVE: 'inactive', // hidden from the website, still visible in the admin panel
});

const VENUE_STATUS = Object.freeze({
    ACTIVE: 'active', // shown on the website
    INACTIVE: 'inactive', // hidden from the website, still visible in the admin panel
    DRAFT: 'draft', // not yet published
});
// Organizer verification by an admin (requirements §3.13)
const VERIFICATION_STATUS = Object.freeze({
    INVITED: 'invited', // invite sent; the organiser has not submitted their details yet
    PENDING: 'pending', // submitted (or created by an admin), awaiting review
    CHANGES_REQUESTED: 'changes_requested', // sent back to the organiser with a note
    VERIFIED: 'verified', // events can be published
    REJECTED: 'rejected', // final; the invite link is closed for good
});

// Documents an organiser uploads during onboarding (one of each)
const ORGANIZER_DOCUMENT_TYPE = Object.freeze({
    INCORPORATION_CERTIFICATE: 'incorporation_certificate',
    GST_CERTIFICATE: 'gst_certificate',
    PAN_CARD: 'pan_card',
});

// The organiser's payout account at the payment provider (bank details are never stored here)
const PAYOUT_ACCOUNT_STATUS = Object.freeze({
    NOT_LINKED: 'not_linked',
    PENDING: 'pending', // linked, still being checked by the provider
    ACTIVE: 'active',
});

// When an organizer's share of ticket sales is paid out
const PAYOUT_SCHEDULE = Object.freeze({
    AFTER_EVENT: 'after_event',
    WEEKLY: 'weekly',
    MONTHLY: 'monthly',
});

// Requirements §3.4: Draft, Published, Unpublished, Cancelled, Completed
const EVENT_STATUS = Object.freeze({
    DRAFT: 'draft',
    PUBLISHED: 'published',
    UNPUBLISHED: 'unpublished',
    CANCELLED: 'cancelled',
    COMPLETED: 'completed',
});


// Requirements §3.4: Draft, Published, Unpublished, Cancelled, Completed
const BANNER_STATUS = Object.freeze({
    ACTIVE: 'active',
    INACTIVE: 'inactive',
});

// CMS pages (About us, Terms, Privacy...): only published pages are shown on the website
const CMS_PAGE_STATUS = Object.freeze({
    ACTIVE: 'active',
    INACTIVE: 'inactive',
});

// Whether customers can buy an ACTIVE ticket type right now. Worked out on every
// read, never stored (see TicketType.saleStatus).
const TICKET_TYPE_STATUS = Object.freeze({
    ON_SALE: 'on_sale', // customers can buy it now
    SOLD_OUT: 'sold_out', // no stock left (may come back if a reservation is released)
    SALES_ENDED: 'sales_ended', // salesEndAt has passed
});

const EVENT_TYPE = Object.freeze({
    OFFLINE: 'offline', // at a venue
    ONLINE: 'online', // no venue
});

// How much a customer gets back when cancelling (applied by the refund rules)
const CANCELLATION_POLICY_TIER = Object.freeze({
    FLEXIBLE: 'flexible',
    STANDARD: 'standard',
    STRICT: 'strict',
    NON_REFUNDABLE: 'non_refundable',
});

// Facilities a venue can list (shown as icons / filters on the website)
const VENUE_AMENITIES = Object.freeze([
    'parking',
    'wheelchair_access',
    'food_court',
    'wifi',
    'air_conditioning',
    'restrooms',
    'cloakroom',
    'first_aid',
]);

module.exports = {
    VENUE_AMENITIES,
    EVENT_STATUS,
    BANNER_STATUS,
    CMS_PAGE_STATUS,
    EVENT_TYPE,
    TICKET_TYPE_STATUS,
    TICKET_STATUS,
    CANCELLATION_POLICY_TIER,
    USER_STATUS,
    ADMIN_STATUS,
    AUTH_PROVIDER,
    OTP_PURPOSE,
    TOKEN_ROLE,
    CATEGORY_STATUS,
    VENUE_STATUS,
    VERIFICATION_STATUS,
    ORGANIZER_DOCUMENT_TYPE,
    PAYOUT_ACCOUNT_STATUS,
    PAYOUT_SCHEDULE,
    COUPON_STATUS,
    COUPON_DISCOUNT_TYPE,
    DATE_FORMATS,
    CURRENCIES,
};
