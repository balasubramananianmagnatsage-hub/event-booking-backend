// Turns Ajv schema errors into [{ field, message }] with readable messages.
// One entry per field (its first problem), in the order the errors were found.
//
// A schema property may set `errorMessage` to replace the generic message for
// anything except a missing field, e.g. { type: 'string', pattern: '^[0-9]{6}$',
// errorMessage: 'otp must be a 6-digit code' }.

const fieldOf = (error) => {
    const path = (error.instancePath || '').replace(/^\//, '').replace(/\//g, '.');
    if (error.keyword === 'required') {
        return path ? `${path}.${error.params.missingProperty}` : error.params.missingProperty;
    }
    return path;
};

const messageFor = (error, field) => {
    const { keyword, params = {} } = error;
    const label = field || 'Request body';

    if (keyword === 'required') return `${label} is required`;
    if (error.parentSchema?.errorMessage) return error.parentSchema.errorMessage;

    switch (keyword) {
        case 'type':
            return field ? `${label} must be a ${params.type}` : 'Request body must be a JSON object';
        case 'format':
            return params.format === 'email' ? `${label} must be a valid email address` : `${label} must be a valid ${params.format}`;
        case 'minLength':
            return params.limit === 1 ? `${label} cannot be empty` : `${label} must be at least ${params.limit} characters`;
        case 'maxLength':
            return `${label} must be at most ${params.limit} characters`;
        case 'minimum':
            return `${label} must be ${params.limit} or more`;
        case 'maximum':
            return `${label} must be ${params.limit} or less`;
        case 'enum':
            return `${label} must be one of: ${params.allowedValues.join(', ')}`;
        case 'pattern':
            return `${label} is invalid`;
        default:
            return `${label} ${error.message}`;
    }
};

const formatValidationErrors = (errors = []) => {
    const seen = new Set();
    const details = [];

    for (const error of errors) {
        const field = fieldOf(error);
        if (seen.has(field)) continue;
        seen.add(field);
        details.push({ field: field || 'body', message: messageFor(error, field) });
    }

    return details;
};

module.exports = { formatValidationErrors };
