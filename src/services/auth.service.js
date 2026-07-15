import bcrypt from 'bcryptjs';
import { User } from '../models/user.model.js';
import { TeacherProfile } from '../models/teacher-profile.model.js';
import { StudentProfile } from '../models/student-profile.model.js';
import { AppError } from '../errors/app-error.js';
import { generateRawToken, hashToken } from './token.service.js';
import { sendResetPasswordEmail, sendVerificationEmail } from './email.service.js';
import { env } from '../config/env.js';

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour
const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000; // 1 minute

async function issueVerificationToken(user, { waitForEmail = true } = {}) {
  const rawToken = generateRawToken();
  user.emailVerificationTokenHash = hashToken(rawToken);
  user.emailVerificationExpires = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);
  user.emailVerificationLastSentAt = new Date();
  await user.save();

  const verificationUrl = `${env.clientBaseUrl}/auth/verify-email/${rawToken}`;
  const sendPromise = sendVerificationEmail(user.email, { name: user.name, verificationUrl });
  if (waitForEmail) {
    await sendPromise;
  } else {
    sendPromise.catch((err) => console.error('[auth] verification email failed:', err));
  }
}

export async function registerUser({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) throw AppError.conflict('An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });
  await issueVerificationToken(user, { waitForEmail: false });
  return user;
}

export async function authenticateUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw AppError.unauthorized('Invalid email or password');
  }
  if (user.isHeld) {
    throw AppError.forbidden(
      user.heldReason ? `Your account is on hold: ${user.heldReason}` : 'Your account is on hold. Please contact support.'
    );
  }
  if (!user.isEmailVerified) {
    throw AppError.forbidden('Please verify your email before signing in', { code: 'EMAIL_NOT_VERIFIED' });
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw AppError.unauthorized('Invalid email or password');
  return user;
}

export async function verifyEmailToken(token) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpires');

  if (!user) throw AppError.badRequest('This verification link is invalid or has expired');

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpires = undefined;
  user.emailVerificationLastSentAt = undefined;
  await user.save();
  return user;
}

export async function resendVerificationEmail(email) {
  const user = await User.findOne({ email }).select('+emailVerificationLastSentAt');
  // Do not reveal whether the account exists, and skip already-verified accounts silently.
  if (!user || user.isEmailVerified) return;

  if (
    user.emailVerificationLastSentAt &&
    Date.now() - user.emailVerificationLastSentAt.getTime() < VERIFICATION_RESEND_COOLDOWN_MS
  ) {
    throw AppError.badRequest('Please wait a moment before requesting another verification email');
  }

  await issueVerificationToken(user);
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email });
  // Do not reveal whether the account exists.
  if (!user) return;

  const rawToken = generateRawToken();
  user.resetPasswordTokenHash = hashToken(rawToken);
  user.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await user.save();

  const resetUrl = `${env.clientBaseUrl}/auth/reset-password/${rawToken}`;
  await sendResetPasswordEmail(user.email, { name: user.name, resetUrl });
}

export async function resetPassword({ token, password }) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpires');

  if (!user) throw AppError.badRequest('This reset link is invalid or has expired');

  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  return user;
}

export async function selectRole(userId, role) {
  const user = await User.findById(userId);
  if (!user) throw AppError.notFound('User not found');
  if (user.roleSelected) throw AppError.conflict('Role has already been selected');
  user.role = role;
  user.roleSelected = true;
  await user.save();

  if (role === 'teacher') {
    await TeacherProfile.findOneAndUpdate(
      { user: user._id },
      { $setOnInsert: { user: user._id } },
      { upsert: true, new: true }
    );
  } else if (role === 'student') {
    await StudentProfile.findOneAndUpdate(
      { user: user._id },
      { $setOnInsert: { user: user._id } },
      { upsert: true, new: true }
    );
  }

  return user;
}
