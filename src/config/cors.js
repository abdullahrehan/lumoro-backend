import { env } from './env.js';

const localDevOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/;

export function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (env.corsOrigins.includes(origin)) return true;
  if (env.nodeEnv !== 'production' && localDevOriginPattern.test(origin)) return true;
  return false;
}
