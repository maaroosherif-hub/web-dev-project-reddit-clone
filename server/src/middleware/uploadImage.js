import multer from 'multer';
import { httpError } from '../utils/httpError.js';

// Express reads JSON by itself, but not forms with files (multipart/form-data).
// multer unpacks them: the text fields go to req.body, the file to req.file.
// A normal JSON request (a text post) passes straight through.

export const MAX_IMAGE_MB = 10;

// What the browser SAYS the file is. Only a first filter: anyone can lie about it,
// so the controller also checks the real bytes (detectImageType below).
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

const upload = multer({
  // Keep the file in memory (not on our disk): it goes straight on to Cloudinary.
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, done) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) done(null, true);
    else done(httpError(400, 'Only JPG, PNG, GIF or WebP images'));
  },
});

// One file, in the form field called "image".
// multer's own errors (e.g. "file too large") become clear 400 messages.
export function uploadPostImage(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(httpError(400, `Image must be at most ${MAX_IMAGE_MB} MB`));
    }
    if (err instanceof multer.MulterError) {
      return next(httpError(400, 'Send one image in the "image" field'));
    }
    next(err);
  });
}

// The REAL type, read from the file's first bytes ("magic numbers").
// Every format starts with its own signature, whatever the file is called.
// Returns 'jpeg' | 'png' | 'gif' | 'webp', or null if it isn't one of them.
export function detectImageType(buffer) {
  const starts = (bytes, at = 0) => bytes.every((b, i) => buffer[at + i] === b);

  if (starts([0xff, 0xd8, 0xff])) return 'jpeg';
  if (starts([0x89, 0x50, 0x4e, 0x47])) return 'png'; // \x89 P N G
  if (starts([0x47, 0x49, 0x46, 0x38])) return 'gif'; // G I F 8
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return 'webp'; // RIFF....WEBP
  return null;
}
