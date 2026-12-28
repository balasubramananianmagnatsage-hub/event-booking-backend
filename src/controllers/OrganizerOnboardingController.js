const OrganizerOnboardingService = require('@services/OrganizerOnboardingService');
const { success } = require('@utils/api-response');

// The organiser's onboarding page. request.params.token is the token from their invite link.

const getProfile = async (request, reply) => {
    const profile = await OrganizerOnboardingService.get(request.params.token);
    return success(reply, { message: 'Profile fetched successfully', data: { profile } });
};

const updateProfile = async (request, reply) => {
    const profile = await OrganizerOnboardingService.update(request.params.token, request.body);
    return success(reply, { message: 'Saved', data: { profile } });
};

const uploadLogo = async (request, reply) => {
    const profile = await OrganizerOnboardingService.uploadLogo(request.params.token, request.uploads);
    return success(reply, { message: 'Logo uploaded', data: { profile } });
};

const uploadDocument = async (request, reply) => {
    const profile = await OrganizerOnboardingService.uploadDocument(request.params.token, request.body.type, request.uploads);
    return success(reply, { statusCode: 201, message: 'Document uploaded', data: { profile } });
};

const deleteDocument = async (request, reply) => {
    const profile = await OrganizerOnboardingService.deleteDocument(request.params.token, request.params.documentId);
    return success(reply, { message: 'Document removed', data: { profile } });
};

const submit = async (request, reply) => {
    const data = await OrganizerOnboardingService.submit(request.params.token);
    return success(reply, { message: 'Sent for review. We will email you once it is checked.', data });
};

module.exports = { getProfile, updateProfile, uploadLogo, uploadDocument, deleteDocument, submit };
