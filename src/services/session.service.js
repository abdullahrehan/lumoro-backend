import { Session } from '../models/session.model.js';
import { Subscription } from '../models/subscription.model.js';
import { TeacherProfile } from '../models/teacher-profile.model.js';
import { User } from '../models/user.model.js';
import { AppError } from '../errors/app-error.js';
import { createNotification } from './notification.service.js';
import { sendSessionBookedEmail } from './email.service.js';
import { env } from '../config/env.js';

function sendSessionEmailBestEffort(sendEmail, context) {
  try {
    Promise.resolve(sendEmail()).catch((err) => console.error(`[session] ${context} email failed:`, err));
  } catch (err) {
    console.error(`[session] ${context} email failed:`, err);
  }
}

export async function requestFreeTrial(studentId, { teacherId, message }) {
  const teacherProfile = await TeacherProfile.findOne({ user: teacherId, 'verification.stage': 'complete' });
  if (!teacherProfile) throw AppError.notFound('Teacher not found');
  if (!teacherProfile.gig.offersFreeTrial) {
    throw AppError.badRequest('This teacher does not offer a free trial session');
  }

  const session = await Session.create({
    teacher: teacherId,
    student: studentId,
    type: 'free_trial',
    status: 'requested',
    studentMessage: message || '',
  });

  await createNotification({
    user: teacherId,
    type: 'session_requested',
    title: 'New free trial request',
    message: 'A student has requested a free trial session with you.',
    link: '/dashboard/lessons',
  });

  return session;
}

export async function respondToFreeTrial(teacherId, sessionId, { accept, scheduledAt, meetLink }) {
  const session = await Session.findOne({ _id: sessionId, teacher: teacherId, type: 'free_trial' });
  if (!session) throw AppError.notFound('Session request not found');
  if (session.status !== 'requested') throw AppError.conflict('This request has already been handled');

  if (!accept) {
    session.status = 'rejected';
    await session.save();
    await createNotification({
      user: session.student,
      type: 'session_rejected',
      title: 'Trial request declined',
      message: 'The teacher was unable to accept your free trial request at this time.',
    });
    return session;
  }

  if (!scheduledAt) throw AppError.badRequest('scheduledAt is required to accept a session');

  session.status = 'scheduled';
  session.scheduledAt = new Date(scheduledAt);
  session.meetLink = meetLink || '';
  await session.save();

  const [teacher, student] = await Promise.all([User.findById(teacherId), User.findById(session.student)]);

  await Promise.all([
    createNotification({
      user: session.student,
      type: 'session_booked',
      title: 'Free trial booked!',
      message: `Your free trial with ${teacher.name} is confirmed.`,
      link: '/dashboard/lessons',
    }),
    createNotification({
      user: teacherId,
      type: 'session_booked',
      title: 'Session confirmed',
      message: `You confirmed a free trial with ${student.name}.`,
      link: '/dashboard/lessons',
    }),
  ]);

  sendSessionEmailBestEffort(
    () =>
      sendSessionBookedEmail(student.email, {
        name: student.name,
        otherPartyName: teacher.name,
        scheduledAt: session.scheduledAt,
        meetLink: session.meetLink,
        dashboardUrl: `${env.clientBaseUrl}/dashboard/lessons`,
      }),
    'student booking confirmation'
  );
  sendSessionEmailBestEffort(
    () =>
      sendSessionBookedEmail(teacher.email, {
        name: teacher.name,
        otherPartyName: student.name,
        scheduledAt: session.scheduledAt,
        meetLink: session.meetLink,
        dashboardUrl: `${env.clientBaseUrl}/dashboard/lessons`,
      }),
    'teacher booking confirmation'
  );

  return session;
}

export async function bookPaidSession(studentId, { subscriptionId, scheduledAt, meetLink }) {
  const subscription = await Subscription.findOne({ _id: subscriptionId, student: studentId, status: 'active' });
  if (!subscription) throw AppError.notFound('Active subscription not found');

  const session = await Session.create({
    teacher: subscription.teacher,
    student: studentId,
    subscription: subscription._id,
    type: 'paid',
    status: 'scheduled',
    scheduledAt: new Date(scheduledAt),
    meetLink,
  });

  const [teacher, student] = await Promise.all([
    User.findById(subscription.teacher),
    User.findById(studentId),
  ]);

  await Promise.all([
    createNotification({
      user: subscription.teacher,
      type: 'session_booked',
      title: 'New lesson booked',
      message: `${student.name} booked a lesson with you.`,
      link: '/dashboard/lessons',
    }),
    createNotification({
      user: studentId,
      type: 'session_booked',
      title: 'Lesson booked',
      message: `Your lesson with ${teacher.name} is booked.`,
      link: '/dashboard/lessons',
    }),
  ]);

  return session;
}

export async function setMeetLink(teacherId, sessionId, meetLink) {
  const session = await Session.findOne({ _id: sessionId, teacher: teacherId });
  if (!session) throw AppError.notFound('Session not found');
  session.meetLink = meetLink;
  await session.save();
  return session;
}

export async function markSessionComplete(teacherId, sessionId) {
  const session = await Session.findOne({ _id: sessionId, teacher: teacherId });
  if (!session) throw AppError.notFound('Session not found');
  session.status = 'completed';
  await session.save();
  return session;
}

export async function listSessionsFor(userId, role, { scope }) {
  const roleFilter = role === 'teacher' ? { teacher: userId } : { student: userId };
  const now = new Date();

  if (scope === 'upcoming') {
    return Session.find({
      ...roleFilter,
      status: { $in: ['scheduled'] },
    })
      .populate('teacher', 'name avatarUrl')
      .populate('student', 'name avatarUrl')
      .sort({ scheduledAt: 1 });
  }

  if (scope === 'requests') {
    return Session.find({ ...roleFilter, status: 'requested' })
      .populate('teacher', 'name avatarUrl')
      .populate('student', 'name avatarUrl')
      .sort({ createdAt: -1 });
  }

  return Session.find({ ...roleFilter, status: { $in: ['completed', 'cancelled', 'rejected'] } })
    .populate('teacher', 'name avatarUrl')
    .populate('student', 'name avatarUrl')
    .sort({ scheduledAt: -1 });
}
