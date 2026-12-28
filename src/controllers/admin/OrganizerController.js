const OrganizerService = require('@services/OrganizerService');
const { success } = require('@utils/api-response');

const listOrganizers = async (request, reply) => {
    const data = await OrganizerService.list(request.query);
    return success(reply, { message: 'Organisers fetched successfully', data });
};

const summary = async (request, reply) => {
    const data = await OrganizerService.summary();
    return success(reply, { message: 'Organiser summary fetched successfully', data });
};

const createOrganizer = async (request, reply) => {
    const organizer = await OrganizerService.create(request.body, request.admin);
    return success(reply, { statusCode: 201, message: 'Organiser created successfully', data: { organizer } });
};

const inviteOrganizer = async (request, reply) => {
    const data = await OrganizerService.invite(request.body, request.admin);
    return success(reply, { statusCode: 201, message: `Invite sent to ${data.organizer.email}`, data });
};

const resendInvite = async (request, reply) => {
    const data = await OrganizerService.resendInvite(request.params.id, request.admin);
    return success(reply, { message: `A new link was sent to ${data.organizer.email}`, data });
};

const getOrganizer = async (request, reply) => {
    const organizer = await OrganizerService.get(request.params.id);
    return success(reply, { message: 'Organiser fetched successfully', data: { organizer } });
};

const updateOrganizer = async (request, reply) => {
    const organizer = await OrganizerService.update(request.params.id, request.body);
    return success(reply, { message: 'Organiser updated successfully', data: { organizer } });
};

// Streams the file itself (not JSON), so the browser can open or download it
const downloadDocument = async (request, reply) => {
    const { doc, stream } = await OrganizerService.getDocumentFile(request.params.id, request.params.documentId);
    const fileName = doc.originalName.replace(/["\\\r\n]/g, '_');
    return reply
        .type(doc.mimeType)
        .header('Content-Disposition', `inline; filename="${fileName}"`)
        .header('X-Content-Type-Options', 'nosniff')
        .header('Cache-Control', 'private, no-store')
        .send(stream);
};

const verifyOrganizer = async (request, reply) => {
    const organizer = await OrganizerService.verify(request.params.id, request.body, request.admin._id);
    return success(reply, { message: 'Organiser verified', data: { organizer } });
};

const requestChanges = async (request, reply) => {
    const data = await OrganizerService.requestChanges(request.params.id, request.body.note, request.admin._id);
    return success(reply, { message: 'Sent back to the organiser for changes', data });
};

const rejectOrganizer = async (request, reply) => {
    const organizer = await OrganizerService.reject(request.params.id, request.body.reason, request.admin._id);
    return success(reply, { message: 'Organiser rejected', data: { organizer } });
};

const changeStatus = async (request, reply) => {
    const organizer = await OrganizerService.changeStatus(request.params.id, request.body.status, request.admin._id);
    return success(reply, { message: `Organiser is now ${organizer.isActive ? 'active' : 'deactivated'}`, data: { organizer } });
};

const deleteOrganizer = async (request, reply) => {
    await OrganizerService.delete(request.params.id);
    return success(reply, { message: 'Organiser deleted successfully' });
};

module.exports = {
    listOrganizers,
    summary,
    createOrganizer,
    inviteOrganizer,
    resendInvite,
    getOrganizer,
    updateOrganizer,
    downloadDocument,
    verifyOrganizer,
    requestChanges,
    rejectOrganizer,
    changeStatus,
    deleteOrganizer,
};
