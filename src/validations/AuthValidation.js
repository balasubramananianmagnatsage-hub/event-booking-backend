// src/validations/AuthValidation.js
// Route schemas for customer and admin auth, built with provider/ajvProvider.js.
// Every invalid field is reported at once (see utils/validation-error.js).
// Unknown body fields are removed (Fastify's removeAdditional).

const V = require('../providers/ajvProvider');

const MOBILE = '^\\+?[0-9]{7,15}$';
const OTP = '^[0-9]{6}$';
const LETTER_AND_DIGIT = '^(?=.*[A-Za-z])(?=.*[0-9])';

const emailField = () => V.email().trim().lowercase().max(254).label('Email');

// A new password: 8–72 characters (bcrypt reads at most 72 bytes) with a letter and a number
const newPasswordField = label => {
  const rule = `${label} must be 8 to 72 characters and contain at least one letter and one number`;
  return V.string().min(8).max(72).pattern(LETTER_AND_DIGIT).label(label)
    .message({ minLength: rule, maxLength: rule, pattern: rule });
};

// An existing password is only checked against its hash, so no strength rules
const currentPasswordField = label => V.string().min(1).max(72).label(label);

// Must equal another field of the same body (Ajv $data reference)
const sameAs = (otherKey, label, otherLabel) =>
  V.string().const({ $data: `1/${otherKey}` }).label(label).message({ const: `${label} must match ${otherLabel}` });

const otpField = () => V.string().pattern(OTP).label('OTP').message({ pattern: 'OTP must be a 6-digit code' });

const refreshTokenBody = V.schema({
  refreshToken: V.string().min(1).max(512).label('Refresh Token').required(),
});

const emailOnlyBody = V.schema({
  email: emailField().required(),
});

module.exports = {
  /** POST /_o/auth/register */
  register: {
    body: V.schema({
      name: V.string().trim().min(2).max(100).label('Name').required(),
      email: emailField().required(),
      mobile: V.string().trim().pattern(MOBILE).label('Mobile')
        .message({ pattern: 'Mobile must be 7 to 15 digits, optionally starting with +' }).required(),
      password: newPasswordField('Password').required(),
      confirmPassword: sameAs('password', 'Confirm Password', 'Password').required(),
    }),
  },

  /** POST /_o/auth/login · /admin/_o/auth/login */
  login: {
    body: V.schema({
      email: emailField().required(),
      password: currentPasswordField('Password').required(),
    }),
  },

  /** POST /_o/auth/verify-email */
  verifyEmail: {
    body: V.schema({
      email: emailField().required(),
      otp: otpField().required(),
    }),
  },

  /** POST /_o/auth/resend-otp */
  resendOtp: { body: emailOnlyBody },

  /** POST /_o/auth/forgot-password · /admin/_o/auth/forgot-password */
  forgotPassword: { body: emailOnlyBody },

  /** POST /_o/auth/reset-password · /admin/_o/auth/reset-password */
  resetPassword: {
    body: V.schema({
      email: emailField().required(),
      otp: otpField().required(), // the code from forgot-password
      password: newPasswordField('Password').required(),
      confirmPassword: sameAs('password', 'Confirm Password', 'Password').required(),
    }),
  },

  /** POST /_oa/auth/change-password */
  changePassword: {
    body: V.schema({
      currentPassword: currentPasswordField('Current Password').required(),
      newPassword: newPasswordField('New Password').required(),
      confirmPassword: sameAs('newPassword', 'Confirm Password', 'New Password').required(),
    }),
  },

  /** POST /_o/auth/refresh-token · /admin/_o/auth/refresh-token */
  refreshToken: { body: refreshTokenBody },

  /** POST /_o/auth/logout · /admin/_o/auth/logout */
  logout: { body: refreshTokenBody },

  /** POST /_o/auth/google */
  google: {
    body: V.schema({
      idToken: V.string().min(1).max(4096).label('Google ID Token').required(),
    }),
  },
};
