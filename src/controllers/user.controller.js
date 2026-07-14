import bcrypt from 'bcryptjs';
import { asyncHandler } from '../utils/async-handler.js';
import { ok } from '../utils/api-response.js';
import { AppError } from '../errors/app-error.js';
import { User } from '../models/user.model.js';
import { uploadFile } from '../integrations/cloudinary.client.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, req.body, { new: true });
  ok(res, { user: user.toSafeJSON() });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw AppError.badRequest('No file uploaded');
  const { url } = await uploadFile(req.file, `users/${req.user.id}/avatar`);
  const user = await User.findByIdAndUpdate(req.user.id, { avatarUrl: url }, { new: true });
  ok(res, { user: user.toSafeJSON() });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('+passwordHash');
  if (!user.passwordHash) {
    throw AppError.badRequest('This account signs in with Google and has no password to change');
  }
  const valid = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
  if (!valid) throw AppError.badRequest('Current password is incorrect');
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
  await user.save();
  ok(res, { message: 'Password updated' });
});

export const disconnectGoogleCalendar = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { googleCalendar: { connected: false } },
    { new: true }
  );
  ok(res, { user: user.toSafeJSON() });
});
