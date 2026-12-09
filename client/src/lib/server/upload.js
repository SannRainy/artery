import formidable from 'formidable';
import fs from 'fs/promises';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
]);

export async function parseMultipartForm(req, { maxFileSize = 4 * 1024 * 1024, fieldName = 'image' } = {}) {
  const form = formidable({
    maxFileSize,
    multiples: false,
  });

  const [fields, files] = await form.parse(req);

  const normalizedFields = {};
  for (const [key, val] of Object.entries(fields)) {
    normalizedFields[key] = Array.isArray(val) ? val[0] : val;
  }

  const uploadedEntry = files[fieldName];
  const fileObj = Array.isArray(uploadedEntry) ? uploadedEntry[0] : uploadedEntry;

  if (!fileObj) {
    return { fields: normalizedFields, file: null };
  }

  const mimetype = fileObj.mimetype || '';
  if (!ALLOWED_IMAGE_TYPES.has(mimetype)) {
    await fs.unlink(fileObj.filepath).catch(() => {});
    const err = new Error('Invalid file type. Only images are allowed.');
    err.statusCode = 400;
    throw err;
  }

  try {
    const buffer = await fs.readFile(fileObj.filepath);
    return {
      fields: normalizedFields,
      file: {
        buffer,
        mimetype,
        originalname: fileObj.originalFilename || 'upload.png',
        size: fileObj.size,
      },
    };
  } finally {
    await fs.unlink(fileObj.filepath).catch(() => {});
  }
}
