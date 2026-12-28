const fs = require('fs/promises');
const fsSync = require('fs');
const path = require('path');
const crypto = require('crypto');
const storage = require('../../config/storage');
const AppError = require('../../utils/app-error');
const { validateImage, validateDocument } = require('../../utils/file-validator');

const invalidFile = (part, message) =>
    new AppError(400, message, 'INVALID_FILE', [{ field: part.fieldname, message }]);

// Saves and deletes uploaded files on the local disk (uploads/<folder>/<name>).
//
// Two steps, so a request can be fully checked before anything is written:
//   1. readImage(part)            check one uploaded file, keep it in memory
//   2. writeImages(images, folder) save the checked files under new unique names
class StorageService {
    /** Public URL path of a stored file, e.g. /uploads/events/1718000000-ab12.jpg */
    url(folder, name) {
        return `${storage.publicPrefix}${folder}/${name}`;
    }

    /**
     * Reads one multipart file part and checks it is a real JPEG/PNG/WebP.
     * Throws 400 if not, 413 if it is over the size limit. Writes nothing.
     */
    async readImage(part) {
        const buffer = await part.toBuffer();
        const result = validateImage({ filename: part.filename, mimetype: part.mimetype, buffer });
        if (!result.ok) throw invalidFile(part, result.message);
        return { buffer, originalName: part.filename, extension: result.extension, mimetype: part.mimetype };
    }

    /** Like readImage, for a document: a real PDF, JPEG or PNG. Writes nothing. */
    async readDocument(part) {
        const buffer = await part.toBuffer();
        const result = validateDocument({ filename: part.filename, mimetype: part.mimetype, buffer });
        if (!result.ok) throw invalidFile(part, result.message);
        return { buffer, originalName: part.filename, extension: result.extension, mimetype: result.mimetype };
    }

    /**
     * Saves images returned by readImage(). If one fails, those already written are removed.
     * Returns [{ name, originalName, size, url }]; an empty list saves nothing.
     */
    async writeImages(images, folder) {
        const dir = this.folderPath(folder);
        if (images.length === 0) return [];

        await fs.mkdir(dir, { recursive: true });
        const saved = [];
        try {
            for (const image of images) {
                const name = this.uniqueName(image.extension);
                // 'wx' fails instead of overwriting if the name somehow exists
                await fs.writeFile(path.join(dir, name), image.buffer, { flag: 'wx' });
                saved.push({ name, originalName: image.originalName, size: image.buffer.length, url: this.url(folder, name) });
            }
        } catch (err) {
            await this.deleteMany(folder, saved.map((file) => file.name));
            throw err;
        }
        return saved;
    }

    /** Checks and saves every image in a multipart request (pass request.files()). */
    async saveImages(parts, folder) {
        const images = [];
        for await (const part of parts) images.push(await this.readImage(part));
        if (images.length === 0) throw AppError.badRequest('No image was uploaded', 'NO_FILE');
        return this.writeImages(images, folder);
    }

    /** Deletes a stored file. Returns false if it did not exist. */
    async delete(folder, name) {
        try {
            await fs.unlink(this.filePath(folder, name));
            return true;
        } catch (err) {
            if (err.code === 'ENOENT') return false;
            throw err;
        }
    }

    /** Deletes several files, ignoring ones already gone. */
    async deleteMany(folder, names = []) {
        await Promise.all(names.map((name) => this.delete(folder, name)));
    }

    // ─── Private files ───────────────────────────────────────────────
    // Saved outside the public uploads folder, so no URL can reach them.
    // Serve them only from an authenticated route (createReadStream).

    /** Saves one file returned by readDocument(). Returns { name, originalName, size, mimetype }. */
    async writePrivate(file, folder) {
        const dir = this.privateFolderPath(folder);
        await fs.mkdir(dir, { recursive: true });
        const name = this.uniqueName(file.extension);
        await fs.writeFile(path.join(dir, name), file.buffer, { flag: 'wx' });
        return { name, originalName: file.originalName, size: file.buffer.length, mimetype: file.mimetype };
    }

    /** A readable stream of a private file; 404 if it is gone. */
    async readPrivate(folder, name) {
        const filePath = this.privateFilePath(folder, name);
        try {
            await fs.access(filePath);
        } catch {
            throw AppError.notFound('File not found', 'FILE_NOT_FOUND');
        }
        return fsSync.createReadStream(filePath);
    }

    async deletePrivate(folder, name) {
        try {
            await fs.unlink(this.privateFilePath(folder, name));
            return true;
        } catch (err) {
            if (err.code === 'ENOENT') return false;
            throw err;
        }
    }

    async deletePrivateMany(folder, names = []) {
        await Promise.all(names.map((name) => this.deletePrivate(folder, name)));
    }

    // ─── Helpers ─────────────────────────────────────────────────────

    uniqueName(extension) {
        return `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${extension}`;
    }

    folderPath(folder) {
        if (!storage.folders.includes(folder)) throw AppError.badRequest(`Unknown upload folder "${folder}"`, 'INVALID_FOLDER');
        return path.join(storage.uploadDir, folder);
    }

    // Rejects names like "../../.env" so only files inside the folder can be touched
    filePath(folder, name) {
        this.checkName(name);
        return path.join(this.folderPath(folder), name);
    }

    privateFolderPath(folder) {
        if (!storage.privateFolders.includes(folder)) throw AppError.badRequest(`Unknown private folder "${folder}"`, 'INVALID_FOLDER');
        return path.join(storage.privateDir, folder);
    }

    privateFilePath(folder, name) {
        this.checkName(name);
        return path.join(this.privateFolderPath(folder), name);
    }

    checkName(name) {
        if (!name || name !== path.basename(name) || name.startsWith('.')) {
            throw AppError.badRequest('Invalid file name', 'INVALID_FILE_NAME');
        }
    }
}

module.exports = new StorageService();
