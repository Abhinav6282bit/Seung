import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { getCloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { MediaFile } from '../models/MediaFile.js';
import { AppError } from '../utils/apiHelpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '..', 'uploads');

const MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

export async function uploadBufferToCloud(file, { subfolder = 'misc', resourceType = 'auto', isPrivate = false } = {}) {
  if (!file || !file.buffer) {
    throw new AppError('No file provided.', 400, 'FILE_REQUIRED');
  }

  // Use Cloudinary when configured in production/environment
  if (isCloudinaryConfigured()) {
    const cloudinary = getCloudinary();
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `${env.CLOUDINARY_FOLDER}/${subfolder}`,
          resource_type: resourceType,
          type: isPrivate ? 'authenticated' : 'upload',
        },
        (error, result) => {
          if (error) return reject(new AppError(`Upload failed: ${error.message}`, 502, 'UPLOAD_FAILED'));
          return resolve({ url: result.secure_url, publicId: result.public_id, format: result.format, bytes: result.bytes });
        }
      );
      stream.end(file.buffer);
    });
  }

  // Persistent MongoDB MediaFile fallback when Cloudinary is not configured
  // (survives Render free-tier restarts and serves cleanly via /api/media/:id)
  const safeSub = String(subfolder).replace(/[^a-zA-Z0-9_-]/g, '');
  const ext = MIME_EXT[file.mimetype] || '.bin';
  const stored = await MediaFile.create({
    contentType: file.mimetype || 'application/octet-stream',
    data: file.buffer,
    subfolder: safeSub,
    bytes: file.size || file.buffer.length,
  });

  return {
    url: `/api/media/${stored._id}`,
    publicId: `media:${stored._id}`,
    format: ext.slice(1),
    bytes: stored.bytes,
  };
}
