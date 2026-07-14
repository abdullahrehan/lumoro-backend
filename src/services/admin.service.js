import { User } from '../models/user.model.js';
import { TeacherProfile } from '../models/teacher-profile.model.js';
import { StudentProfile } from '../models/student-profile.model.js';
import { Subscription } from '../models/subscription.model.js';
import { AppError } from '../errors/app-error.js';
import { createNotification } from './notification.service.js';

export async function deleteUser(actingUser, targetUserId) {
  if (targetUserId === actingUser.id) {
    throw AppError.badRequest('You cannot delete your own account');
  }

  const target = await User.findById(targetUserId);
  if (!target) throw AppError.notFound('User not found');

  if (target.isSuperAdmin) {
    throw AppError.forbidden('The super admin account cannot be deleted');
  }
  if (target.role === 'admin' && !actingUser.isSuperAdmin) {
    throw AppError.forbidden('Only a super admin can delete an admin account');
  }

  if (target.role === 'teacher') await TeacherProfile.deleteOne({ user: target._id });
  else if (target.role === 'student') await StudentProfile.deleteOne({ user: target._id });

  await User.deleteOne({ _id: target._id });
}

export async function setUserAdminRole(actingUser, targetUserId, makeAdmin) {
  if (targetUserId === actingUser.id) {
    throw AppError.badRequest('You cannot change your own admin status');
  }

  const target = await User.findById(targetUserId);
  if (!target) throw AppError.notFound('User not found');
  if (target.isSuperAdmin) {
    throw AppError.forbidden("The super admin's role cannot be changed");
  }

  if (makeAdmin) {
    if (target.role === 'admin') throw AppError.conflict('This user is already an admin');
    target.previousRole = target.role;
    target.role = 'admin';
    target.roleSelected = true;
    target.onboardingComplete = true;
  } else {
    if (target.role !== 'admin') throw AppError.conflict('This user is not an admin');
    target.role = target.previousRole || null;
    target.previousRole = null;
    target.roleSelected = Boolean(target.role);
    target.onboardingComplete = false;
  }

  await target.save();
  return target;
}

export async function listUsers({ role, q, page, limit }) {
  const filter = { isSuperAdmin: { $ne: true } };
  if (role) filter.role = role;
  if (q) filter.$or = [{ name: { $regex: q, $options: 'i' } }, { email: { $regex: q, $options: 'i' } }];

  const skip = (page - 1) * limit;
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  const counts = await Promise.all(
    users.map(async (u) => {
      if (u.role === 'student') {
        return Subscription.countDocuments({ student: u._id, status: 'active' });
      }
      if (u.role === 'teacher') {
        return Subscription.countDocuments({ teacher: u._id, status: 'active' });
      }
      return 0;
    })
  );

  const items = users.map((u, i) => ({
    ...u.toSafeJSON(),
    connectionCount: counts[i],
  }));

  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export async function getUserFullProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw AppError.notFound('User not found');

  const profile =
    user.role === 'teacher'
      ? await TeacherProfile.findOne({ user: userId })
      : user.role === 'student'
        ? await StudentProfile.findOne({ user: userId })
        : null;

  let subscriptions = [];
  if (user.role === 'teacher') {
    subscriptions = await Subscription.find({ teacher: userId, status: 'active' })
      .populate('student', 'name avatarUrl email')
      .sort({ startedAt: -1 });
  } else if (user.role === 'student') {
    subscriptions = await Subscription.find({ student: userId, status: 'active' })
      .populate('teacher', 'name avatarUrl email')
      .sort({ startedAt: -1 });
  }

  return { user: user.toSafeJSON(), profile, subscriptions };
}

export async function setUserHold(userId, held, reason = '') {
  const user = await User.findByIdAndUpdate(
    userId,
    { isHeld: held, heldReason: held ? reason : '' },
    { new: true }
  );
  if (!user) throw AppError.notFound('User not found');
  if (held) {
    await createNotification({
      user: userId,
      type: 'account_held',
      title: 'Account on hold',
      message: `Your account has been placed on hold: ${reason}`,
    });
  }
  return user;
}

export async function getDashboardStats() {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [newUsers, newStudents, newTeachers, totalUsers, totalTeachers, totalStudents] = await Promise.all([
    User.countDocuments({ createdAt: { $gte: startOfMonth } }),
    User.countDocuments({ role: 'student', createdAt: { $gte: startOfMonth } }),
    User.countDocuments({ role: 'teacher', createdAt: { $gte: startOfMonth } }),
    User.countDocuments({}),
    User.countDocuments({ role: 'teacher' }),
    User.countDocuments({ role: 'student' }),
  ]);

  return { newUsers, newStudents, newTeachers, totalUsers, totalTeachers, totalStudents };
}
