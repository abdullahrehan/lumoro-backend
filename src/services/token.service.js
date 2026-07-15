import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signAuthToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export function signOAuthTransferToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role, purpose: 'oauth_transfer' }, env.jwtSecret, {
    expiresIn: '2m',
  });
}

export function verifyOAuthTransferToken(token) {
  const payload = jwt.verify(token, env.jwtSecret);
  if (payload?.purpose !== 'oauth_transfer') {
    throw new Error('Invalid OAuth transfer token');
  }
  return payload;
}

export function generateRawToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}
