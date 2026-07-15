import { env } from '../config/env.js';
import { asyncHandler } from '../utils/async-handler.js';
import { ok, created } from '../utils/api-response.js';
import { AppError } from '../errors/app-error.js';
import { User } from '../models/user.model.js';
import { signAuthToken, signOAuthTransferToken, verifyOAuthTransferToken } from '../services/token.service.js';
import {
  registerUser,
  authenticateUser,
  requestPasswordReset,
  resetPassword,
  verifyEmailToken,
  resendVerificationEmail,
  selectRole,
} from '../services/auth.service.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function issueSession(res, user) {
  const token = signAuthToken(user);
  res.cookie(env.cookieName, token, COOKIE_OPTIONS);
  return token;
}

function destinationForUser(user) {
  if (user.role === 'admin') return '/admin';
  if (user.roleSelected && user.onboardingComplete) return '/dashboard';
  if (user.roleSelected) return `/onboarding/${user.role}`;
  return '/onboarding/role';
}

export const register = asyncHandler(async (req, res) => {
  const user = await registerUser(req.body);
  created(res, { email: user.email });
});

export const login = asyncHandler(async (req, res) => {
  const user = await authenticateUser(req.body);
  issueSession(res, user);
  ok(res, { user: user.toSafeJSON() });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(env.cookieName, { ...COOKIE_OPTIONS, maxAge: undefined });
  ok(res, { loggedOut: true });
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw AppError.notFound('User not found');
  ok(res, { user: user.toSafeJSON() });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await requestPasswordReset(req.body.email);
  ok(res, { message: 'If an account exists for this email, a reset link has been sent.' });
});

export const resetPasswordHandler = asyncHandler(async (req, res) => {
  await resetPassword(req.body);
  ok(res, { message: 'Password updated. You can now sign in.' });
});

export const verifyEmailHandler = asyncHandler(async (req, res) => {
  const user = await verifyEmailToken(req.body.token);
  issueSession(res, user);
  ok(res, { user: user.toSafeJSON() });
});

export const resendVerificationHandler = asyncHandler(async (req, res) => {
  await resendVerificationEmail(req.body.email);
  ok(res, { message: 'If that account needs verifying, a new link has been sent.' });
});

export const selectRoleHandler = asyncHandler(async (req, res) => {
  const user = await selectRole(req.user.id, req.body.role);
  ok(res, { user: user.toSafeJSON() });
});

export const googleStatus = asyncHandler(async (req, res) => {
  ok(res, { enabled: env.google.enabled });
});

export const googleCallback = asyncHandler(async (req, res) => {
  // req.user set by passport
  const user = req.user;
  const transferToken = signOAuthTransferToken(user);
  const callbackUrl = new URL('/auth/oauth/callback', env.clientBaseUrl);
  callbackUrl.searchParams.set('token', transferToken);

  res.redirect(callbackUrl.toString());
});

export const exchangeOAuthToken = asyncHandler(async (req, res) => {
  const transferToken = req.body?.token;
  if (!transferToken) throw AppError.badRequest('Missing OAuth token');

  let payload;
  try {
    payload = verifyOAuthTransferToken(transferToken);
  } catch {
    throw AppError.unauthorized('OAuth session expired, please sign in again');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw AppError.unauthorized('OAuth session expired, please sign in again');
  if (user.isHeld) {
    throw AppError.forbidden(
      user.heldReason ? `Your account is on hold: ${user.heldReason}` : 'Your account is on hold. Please contact support.'
    );
  }

  ok(res, {
    token: signAuthToken(user),
    cookieName: env.cookieName,
    destination: destinationForUser(user),
    user: user.toSafeJSON(),
  });
});
