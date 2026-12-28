const OrganizerModel = require('@models/Organizer');
const AppError = require('@utils/app-error');
const StorageService = require('@services/integrations/StorageService');

const { LOGO_FOLDER, DOCUMENT_FOLDER } = OrganizerModel;
const MAX_LOGO_BYTES = 1024 * 1024; // "Upload a square PNG, under 1 MB"

// The organiser's onboarding page, reached through the link in their invite email.
// The token in the link is the only credential: no login. Every method first finds
// the organiser by token; an unknown, expired, used or rejected link gets the same 404.
class OrganizerOnboardingService {
    async findByToken(token) {
        const organizer = await OrganizerModel.findByInviteToken(token);
        if (!organizer) {
            throw AppError.notFound('This link is invalid or has expired. Ask the event team for a new one.', 'INVITE_LINK_INVALID');
        }
        return organizer;
    }

    /** The page's current state: their answers so far, documents, and what is still missing */
    async get(token) {
        const organizer = await this.findByToken(token);
        return organizer.toOnboardingJSON();
    }

    /** "Your answers save as you type": saves only the fields sent */
    async update(token, payload) {
        const organizer = await this.findByToken(token);
        organizer.set(payload);
        await organizer.save();
        return organizer.toOnboardingJSON();
    }

    /** Sets or replaces the logo (public image, under 1 MB) */
    async uploadLogo(token, uploads) {
        const organizer = await this.findByToken(token);
        const [image] = uploads;
        if (!image) throw AppError.badRequest('Choose a logo image to upload', 'NO_FILE');
        if (image.buffer.length > MAX_LOGO_BYTES) {
            throw new AppError(413, 'The logo must be under 1 MB', 'FILE_TOO_LARGE', [{ field: 'logo', message: 'The logo must be under 1 MB' }]);
        }

        const [saved] = await StorageService.writeImages([image], LOGO_FOLDER);
        const oldLogo = organizer.logo;
        organizer.logo = saved.name;
        try {
            await organizer.save();
        } catch (err) {
            await StorageService.delete(LOGO_FOLDER, saved.name);
            throw err;
        }
        if (oldLogo) await StorageService.delete(LOGO_FOLDER, oldLogo);
        return organizer.toOnboardingJSON();
    }

    /** Uploads one document; a second upload of the same type replaces the first */
    async uploadDocument(token, type, uploads) {
        const organizer = await this.findByToken(token);
        const [file] = uploads;
        if (!file) throw AppError.badRequest('Choose a file to upload', 'NO_FILE');

        const saved = await StorageService.writePrivate(file, DOCUMENT_FOLDER);
        const old = organizer.documentOfType(type);
        if (old) organizer.documents.pull(old._id);
        organizer.documents.push({
            type,
            fileName: saved.name,
            originalName: saved.originalName,
            mimeType: saved.mimetype,
            size: saved.size,
        });

        try {
            await organizer.save();
        } catch (err) {
            await StorageService.deletePrivate(DOCUMENT_FOLDER, saved.name);
            throw err;
        }
        if (old) await StorageService.deletePrivate(DOCUMENT_FOLDER, old.fileName);
        return organizer.toOnboardingJSON();
    }

    async deleteDocument(token, documentId) {
        const organizer = await this.findByToken(token);
        const doc = organizer.documents.id(documentId);
        if (!doc) throw AppError.notFound('Document not found', 'DOCUMENT_NOT_FOUND');

        const { fileName } = doc;
        organizer.documents.pull(doc._id);
        await organizer.save();
        await StorageService.deletePrivate(DOCUMENT_FOLDER, fileName);
        return organizer.toOnboardingJSON();
    }

    /**
     * Sends the profile for review. Every required field and all three documents
     * must be there. Closes the link: it works again only if an admin asks for changes.
     */
    async submit(token) {
        const organizer = await this.findByToken(token);
        const missing = organizer.missingForSubmit;
        if (missing.length > 0) {
            throw new AppError(
                422,
                'Complete these before submitting',
                'ONBOARDING_INCOMPLETE',
                missing.map((field) => ({ field, message: `${field.replace('documents.', '')} is required` }))
            );
        }
        organizer.markSubmitted();
        await organizer.save();
        return { verificationStatus: organizer.verificationStatus, submittedAt: organizer.submittedAt };
    }
}

module.exports = new OrganizerOnboardingService();
