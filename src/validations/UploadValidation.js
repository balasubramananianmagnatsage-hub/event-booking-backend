const V = require('@providers/ajvProvider');
const storage = require('@config/storage');

// The file itself is checked in StorageService (type, content, size); this only checks the URL.
const folderField = () => V.string().enum(storage.folders).label('Folder')
    .message({ enum: `Folder must be one of: ${storage.folders.join(', ')}` });

module.exports = {
    /** POST /uploads/:folder (multipart/form-data, one or more image files) */
    uploadImages: {
        params: V.schema({
            folder: folderField().required(),
        }),
    },

    /** DELETE /uploads/:folder/:fileName */
    deleteImage: {
        params: V.schema({
            folder: folderField().required(),
            fileName: V.string().pattern('^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$').label('File name')
                .message({ pattern: 'File name is not valid' }).required(),
        }),
    },
};
