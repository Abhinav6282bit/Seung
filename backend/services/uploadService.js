import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { getCloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { env } from '../config/env.js';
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

  // Safe local disk fallback for development/single-host setups
  const safeSub = String(subfolder).replace(/[^a-zA-Z0-9_-]/g, '');
  const ext = MIME_EXT[file.mimetype] || '.bin';
  const dir = path.join(LOCAL_UPLOADS_DIR, safeSub);
  fs.mkdirSync(dir, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(dir, filename);
  fs.writeFileSync(fullPath, file.buffer);

  return {
    url: `/uploads/${safeSub}/${filename}`,
    publicId: `local:${safeSub}/${filename}`,
    format: ext.slice(1),
    bytes: file.size,
  };
}
