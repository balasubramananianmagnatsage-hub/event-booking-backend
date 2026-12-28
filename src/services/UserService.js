const UserModel = require('@models/User');
const AppError = require('@utils/app-error');
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

class UserService {
    // ─── List ────────────────────────────────────────────────────────
    async list({ search, status, page, limit } = {}) {
        const filter = {};
        if (status) filter.status = status;
        if (search) {
            const pattern = new RegExp(escapeRegex(search), 'i');
            filter.$or = [{ code: pattern }];
        }

        return UserModel.paginate(filter, {
            page, limit,
            sort: { createdAt: -1 }
        });
    }
    
    // ─── Get / Update ────────────────────────────────────────────────
    async get(id) {
        return  await UserModel.findByIdOrFail(id);
    }

    // ─── Change Status ────────────────────────────────────────────────

    async changeStatus(id, status, adminId) {
        const user = await UserModel.findByIdOrFail(id);
        user.status = status;
        return user.save();
    }

    // ─── Delete ──────────────────────────────────────────────────────
    /** Removes the user and its image files for good. */
    async delete(id) {
        const user = await UserModel.findByIdOrFail(id);
        await user.deleteOne();
    }
}
module.exports = new UserService();
