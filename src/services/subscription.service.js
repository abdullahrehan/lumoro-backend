import { Subscription } from '../models/subscription.model.js';
import { TeacherProfile } from '../models/teacher-profile.model.js';
import { AppError } from '../errors/app-error.js';
import { createNotification } from './notification.service.js';

export async function createSubscription(studentId, teacherId) {
  const teacherProfile = await TeacherProfile.findOne({ user: teacherId, 'verification.stage': 'complete' });
  if (!teacherProfile) throw AppError.notFound('Teacher not found');

  const existing = await Subscription.findOne({ teacher: teacherId, student: studentId, status: 'active' });
  if (existing) throw AppError.conflict('You already have an active subscription with this teacher');

  // Dummy payment: no real charge is made. See plan.md "Out of Scope for MVP".
  const subscription = await Subscription.create({
    teacher: teacherId,
    student: studentId,
    monthlyPrice: teacherProfile.gig.monthlyPrice,
    lecturesPerMonth: teacherProfile.gig.lecturesPerMonth,
    status: 'active',
  });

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
