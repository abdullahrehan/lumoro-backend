import fs from 'node:fs';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { nanoid } from 'nanoid';
import { env } from '../config/env.js';
import { AppError } from '../errors/app-error.js';

if (env.cloudinary.enabled) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

const devUploadsDir = path.resolve(process.cwd(), 'uploads');

function uploadToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: `${env.cloudinary.folder}/${folder}`, public_id: nanoid(12), resource_type: 'auto' },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    uploadStream.end(buffer);
  });
}

/**
 * Uploads a multer memory-storage file (avatars, gig images, CVs, certifications, chat images).
 * Uses Cloudinary when configured; otherwise falls back to writing the file to backend/uploads
 * for local dev, matching the same pattern as the email service's Gmail fallback.
 */
export async function uploadFile(file, folder) {
  if (env.cloudinary.enabled) {
    const result = await uploadToCloudinary(file.buffer, folder);
    return { url: result.secure_url, provider: 'cloudinary', publicId: result.public_id };
  }

  if (env.nodeEnv === 'production') {
    throw new AppError(
      'File uploads are not configured. Please set Cloudinary environment variables before uploading files.',
      503
    );
  }

  fs.mkdirSync(devUploadsDir, { recursive: true });
  const ext = path.extname(file.originalname);
  const filename = `${nanoid(12)}${ext}`;
  fs.writeFileSync(path.join(devUploadsDir, filename), file.buffer);
  console.log('[upload:dev] CLOUDINARY_* not set — file saved locally instead.');
  return { url: `${env.apiBaseUrl}/uploads/${filename}`, provider: 'dev-fallback' };
}
