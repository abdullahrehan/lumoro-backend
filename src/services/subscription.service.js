import { Subscription } from '../models/subscription.model.js';
import { TeacherProfile } from '../models/teacher-profile.model.js';
import { AppError } from '../errors/app-error.js';
import { createNotification } from './notification.service.js';

export async function createSubscription(studentId, teacherId) {
  const teacherProfile = await TeacherProfile.findOne({ user: teacherId, 'verification.stage': 'complete' });
  if (!teacherProfile) throw AppError.notFound('Teacher not found');

  const existing = await Subscription.findOne({ teacher: teacherId, student: studentId, status: 'active' });
  if (existing) return existing;

  // Dummy payment: no real charge is made. See plan.md "Out of Scope for MVP".
  let subscription;
  try {
    subscription = await Subscription.create({
      teacher: teacherId,
      student: studentId,
      monthlyPrice: teacherProfile.gig.monthlyPrice,
      lecturesPerMonth: teacherProfile.gig.lecturesPerMonth,
      status: 'active',
    });
  } catch (err) {
    if (err?.code === 11000) {
      const duplicate = await Subscription.findOne({ teacher: teacherId, student: studentId, status: 'active' });
      if (duplicate) return duplicate;
      throw AppError.conflict('A stale subscription index is blocking this subscription. Please restart the API so indexes can be repaired.');
    }
    throw err;
  }

  await createNotification({
    user: teacherId,
    type: 'subscription_started',
    title: 'New subscription',
    message: 'A student subscribed to your monthly lessons.',
    link: '/dashboard',
  });

  return subscription;
}

export async function cancelSubscription(userId, subscriptionId) {
  const subscription = await Subscription.findOne({
    _id: subscriptionId,
    $or: [{ teacher: userId }, { student: userId }],
  });
  if (!subscription) throw AppError.notFound('Subscription not found');
  subscription.status = 'cancelled';
  subscription.cancelledAt = new Date();
  await subscription.save();

  const notifyUser = subscription.teacher.toString() === userId ? subscription.student : subscription.teacher;
  await createNotification({
    user: notifyUser,
    type: 'subscription_cancelled',
    title: 'Subscription cancelled',
    message: 'A subscription was cancelled.',
  });

  return subscription;
}

export async function listMySubscriptions(userId, role) {
  const filter = role === 'teacher' ? { teacher: userId } : { student: userId };
  return Subscription.find(filter)
    .populate('teacher', 'name avatarUrl')
    .populate('student', 'name avatarUrl')
    .sort({ createdAt: -1 });
}
