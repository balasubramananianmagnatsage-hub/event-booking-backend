const OrganizerOnboardingController = require('@controllers/OrganizerOnboardingController');
const OrganizerOnboardingValidation = require('@validations/OrganizerOnboardingValidation');
const StorageService = require('@services/integrations/StorageService');
const parseMultipart = require('@hooks/parse-multipart.hook');

// Mounted at /api/v1/_o/organizer-onboarding: the organiser's onboarding page.
// No login: the token from the invite email (in the URL) is the credential.
module.exports = async (fastify) => {
    const logoUpload = { preValidation: parseMultipart({ fileField: 'logo', maxFiles: 1 }) };
    const documentUpload = {
        preValidation: parseMultipart({ fileField: 'file', maxFiles: 1, read: (part) => StorageService.readDocument(part) }),
    };

    fastify.get('/:token', { schema: OrganizerOnboardingValidation.token }, OrganizerOnboardingController.getProfile);
    fastify.put('/:token', { schema: OrganizerOnboardingValidation.updateProfile }, OrganizerOnboardingController.updateProfile);
    fastify.put('/:token/logo', { ...logoUpload, schema: OrganizerOnboardingValidation.token }, OrganizerOnboardingController.uploadLogo);
    fastify.post('/:token/documents', { ...documentUpload, schema: OrganizerOnboardingValidation.uploadDocument }, OrganizerOnboardingController.uploadDocument);
    fastify.delete('/:token/documents/:documentId', { schema: OrganizerOnboardingValidation.documentParams }, OrganizerOnboardingController.deleteDocument);
    fastify.post('/:token/submit', { schema: OrganizerOnboardingValidation.token }, OrganizerOnboardingController.submit);
};
