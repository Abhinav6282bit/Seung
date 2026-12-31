import multer from 'multer';
import { AppError } from '../utils/apiHelpers.js';
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_DOC_TYPES = [...ALLOWED_IMAGE_TYPES, 'application/pdf'];
const memoryStorage = multer.memoryStorage();
export const uploadImage = multer({
  storage: memoryStorage, limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(_req, file, cb) { return ALLOWED_IMAGE_TYPES.includes(file.mimetype) ? cb(null, true) : cb(new AppError('Only JPEG, PNG, and WebP images are allowed.', 400, 'INVALID_FILE_TYPE')); },
});
export const uploadDocument = multer({
  storage: memoryStorage, limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(_req, file, cb) { return ALLOWED_DOC_TYPES.includes(file.mimetype) ? cb(null, true) : cb(new AppError('Only PDF, JPEG, PNG, and WebP files are allowed.', 400, 'INVALID_FILE_TYPE')); },
});
