import formidable from 'formidable';
import fs from 'fs/promises';
import path from 'path';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp']);

function hasValidImageSignature(buffer) {
  if (!buffer || buffer.length < 12) return false;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return true;
  }

  // GIF: GIF8
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return true;
  }

  // WEBP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return true;
  }

  return false;
}

export async function parseMultipartForm(
  req,
  { maxFileSize = 4 * 1024 * 1024, fieldName = 'image' } = {}
) {
  const form = formidable({
    maxFileSize,
    multiples: false,
  });

  let fields;
  let files;
  try {
    [fields, files] = await form.parse(req);
  } catch (err) {
    const parseErr = new Error(
      err.code === 1009 || String(err.message).toLowerCase().includes('maxfilesize')
        ? `File terlalu besar. Maksimal ${Math.round(maxFileSize / (1024 * 1024))}MB.`
        : 'Gagal memproses file upload.'
    );
    parseErr.statusCode = 400;
    throw parseErr;
  }

  const normalizedFields = {};
  for (const [key, val] of Object.entries(fields)) {
    normalizedFields[key] = Array.isArray(val) ? val[0] : val;
  }

  const uploadedEntry = files[fieldName];
  const fileObj = Array.isArray(uploadedEntry) ? uploadedEntry[0] : uploadedEntry;

  if (!fileObj) {
    return { fields: normalizedFields, file: null };
  }

  const mimetype = (fileObj.mimetype || '').toLowerCase();
  const ext = path.extname(fileObj.originalFilename || '').toLowerCase();

  if (!ALLOWED_IMAGE_TYPES.has(mimetype) || (ext && !ALLOWED_EXTENSIONS.has(ext))) {
    await fs.unlink(fileObj.filepath).catch(() => {});
    const err = new Error('Format file tidak valid. Hanya gambar JPG, PNG, GIF, atau WEBP yang diizinkan.');
    err.statusCode = 400;
    throw err;
  }

  try {
    const buffer = await fs.readFile(fileObj.filepath);
    if (!buffer.length || !hasValidImageSignature(buffer)) {
      const err = new Error('Isi file gambar tidak valid atau rusak.');
      err.statusCode = 400;
      throw err;
    }

    return {
      fields: normalizedFields,
      file: {
        buffer,
        mimetype,
        originalname: fileObj.originalFilename || `upload${ext || '.png'}`,
        size: fileObj.size,
      },
    };
  } finally {
    await fs.unlink(fileObj.filepath).catch(() => {});
  }
}
