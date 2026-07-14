import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../errors/app-error.js';
import { User } from '../models/user.model.js';
import { asyncHandler } from '../utils/async-handler.js';

function extractToken(req) {
  if (req.cookies?.[env.cookieName]) return req.cookies[env.cookieName];
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null;
}

export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) throw AppError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw AppError.unauthorized('Session expired, please sign in again');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw AppError.unauthorized();
  if (user.isHeld) {
    throw AppError.forbidden(
      user.heldReason ? `Your account is on hold: ${user.heldReason}` : 'Your account is on hold. Please contact support.'
    );
  }

  req.user = {
    id: user._id.toString(),
    role: user.role,
    isSuperAdmin: user.isSuperAdmin,
    onboardingStatus: user.onboardingStatus,
    email: user.email,
    name: user.name,
  };
  next();
});

export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub);
    if (user && !user.isHeld) {
      req.user = {
        id: user._id.toString(),
        role: user.role,
        onboardingStatus: user.onboardingStatus,
        email: user.email,
        name: user.name,
      };
    }
  } catch {
    // ignore invalid token for optional auth
  }
  next();
});

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!roles.includes(req.user.role)) return next(AppError.forbidden());
    next();
  };
}

export function requireSuperAdmin(req, res, next) {
  if (!req.user) return next(AppError.unauthorized());
  if (!req.user.isSuperAdmin) return next(AppError.forbidden('Only a super admin can perform this action'));
  next();
}
