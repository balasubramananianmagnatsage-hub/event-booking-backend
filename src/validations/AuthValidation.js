// JSON schemas for the auth routes, checked by Fastify before the controller runs.
// Every invalid field is reported at once (see utils/validation-error.js).
// Unknown body fields are removed (Fastify's default removeAdditional).

const email = { type: 'string', format: 'email', maxLength: 254 };

// Rules for a new password. bcrypt uses at most 72 bytes.
const newPasswordRules = (field) => ({
    type: 'string',
    minLength: 8,
    maxLength: 72,
    pattern: '^(?=.*[A-Za-z])(?=.*[0-9])',
    errorMessage: `${field} must be 8 to 72 characters and contain at least one letter and one number`,
});

// Must equal another field of the same body (Ajv $data reference)
const sameAs = (otherField, field) => ({
    type: 'string',
    const: { $data: `1/${otherField}` },
    errorMessage: `${field} must match ${otherField}`,
});

const mobile = {
    type: 'string',
    pattern: '^\\+?[0-9]{7,15}$',
    errorMessage: 'mobile must be 7 to 15 digits, optionally starting with +',
};
const otp = { type: 'string', pattern: '^[0-9]{6}$', errorMessage: 'otp must be a 6-digit code' };
const refreshToken = { type: 'string', minLength: 1, maxLength: 512 };

const body = (properties, required) => ({
    body: { type: 'object', additionalProperties: false, required, properties },
});

const register = body(
    {
        name: { type: 'string', minLength: 2, maxLength: 100 },
        email,
        mobile,
        password: newPasswordRules('password'),
        confirmPassword: sameAs('password', 'confirmPassword'),
    },
    ['name', 'email', 'mobile', 'password', 'confirmPassword']
);

// No password rules here: an existing password is checked against its hash
const login = body({ email, password: { type: 'string', minLength: 1, maxLength: 72 } }, ['email', 'password']);

const verifyEmail = body({ email, otp }, ['email', 'otp']);

const emailOnly = body({ email }, ['email']);

const resetPassword = body(
    {
        email,
        // otp,
        password: newPasswordRules('password'),
        confirmPassword: sameAs('password', 'confirmPassword'),
    },
    ['email',  'password', 'confirmPassword']
);

const changePassword = body(
    {
        currentPassword: { type: 'string', minLength: 1, maxLength: 72 },
        newPassword: newPasswordRules('newPassword'),
        confirmPassword: sameAs('newPassword', 'confirmPassword'),
    },
    ['currentPassword', 'newPassword', 'confirmPassword']
);

const refresh = body({ refreshToken }, ['refreshToken']);

const google = body({ idToken: { type: 'string', minLength: 1, maxLength: 4096 } }, ['idToken']);

module.exports = {
    register,
    login,
    verifyEmail,
    resendOtp: emailOnly,
    forgotPassword: emailOnly,
    resetPassword,
    changePassword,
    refreshToken: refresh,
    logout: refresh,
    google,
};
