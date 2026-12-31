import { AppError, sendError } from '../utils/apiHelpers.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  return sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND');
}
export function errorHandler(err, _req, res, _next) {
  let error = err;
  if (err.name === 'CastError') error = new AppError(`Invalid ${err.path}: ${err.value}`, 400, 'INVALID_ID');
  else if (err.code === 11000) error = new AppError(`Duplicate value for field(s): ${Object.keys(err.keyValue || {}).join(', ') || 'unique key'}.`, 409, 'DUPLICATE_KEY');
  else if (err.name === 'ValidationError') error = new AppError('Validation failed.', 400, 'VALIDATION_ERROR', Object.values(err.errors || {}).map((e) => ({ field: e.path, message: e.message })));
  else if (err.name === 'MulterError') error = new AppError(`File upload error: ${err.message}`, 400, 'UPLOAD_ERROR');
  const statusCode = error.statusCode || 500;
  const message = error.isOperational || !env.IS_PROD ? error.message : 'An unexpected server error occurred.';
  if (statusCode >= 500 && !env.IS_PROD) console.error('[ERROR]', err);
  return sendError(res, message, statusCode, error.code || 'INTERNAL_ERROR', error.details || null);
}
