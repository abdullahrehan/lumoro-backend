import dotenv from 'dotenv';

dotenv.config();

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT) || 5000,
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  apiBaseUrl: process.env.API_BASE_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5000',
  clientBaseUrl: process.env.CLIENT_BASE_URL || 'http://localhost:3000',
  mongodbUri: process.env.NODE_ENV === 'test'
    ? (process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lumoro_test')
    : required('MONGODB_URI', 'mongodb://127.0.0.1:27017/lumoro'),
  jwtSecret: required('JWT_SECRET', 'lumoro-dev-secret-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'lumoro_token',
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackUrl: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/v1/auth/google/callback',
    enabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  },
  gmail: {
    user: process.env.GMAIL_USER || '',
    appPassword: process.env.GMAIL_APP_PASSWORD || '',
    from: process.env.EMAIL_FROM || (process.env.GMAIL_USER ? `Lumoro <${process.env.GMAIL_USER}>` : ''),
    enabled: Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD),
  },
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 10,
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'lumoro',
    enabled: Boolean(
      process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
    ),
  },
};
