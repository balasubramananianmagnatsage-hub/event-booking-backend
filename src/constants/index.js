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

module.exports = { USER_STATUS, ADMIN_STATUS, AUTH_PROVIDER, OTP_PURPOSE, TOKEN_ROLE };
