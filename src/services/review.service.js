import { Review } from '../models/review.model.js';
import { Session } from '../models/session.model.js';
import { TeacherProfile } from '../models/teacher-profile.model.js';
import { AppError } from '../errors/app-error.js';
import { createNotification } from './notification.service.js';

export async function createReview(studentId, { sessionId, rating, comment }) {
  const session = await Session.findOne({ _id: sessionId, student: studentId });
  if (!session) throw AppError.notFound('Session not found');
  if (!['completed', 'scheduled'].includes(session.status)) {
    throw AppError.badRequest('You can only review a session you have taken');
  }
  if (session.reviewed) throw AppError.conflict('This session has already been reviewed');

  const review = await Review.create({ teacher: session.teacher, student: studentId, session: sessionId, rating, comment });
  session.reviewed = true;
  await session.save();

  const teacherProfile = await TeacherProfile.findOne({ user: session.teacher });
  if (teacherProfile) {
    const newCount = teacherProfile.ratingCount + 1;
    const newAvg = (teacherProfile.ratingAvg * teacherProfile.ratingCount + rating) / newCount;
    teacherProfile.ratingAvg = Math.round(newAvg * 10) / 10;
    teacherProfile.ratingCount = newCount;
    await teacherProfile.save();
  }

  await createNotification({
    user: session.teacher,
    type: 'review_received',
    title: 'New review',
    message: `You received a ${rating}-star review.`,
    link: '/dashboard',
  });

  return review;
}

export async function listReviewsForTeacher(teacherId) {
  return Review.find({ teacher: teacherId }).populate('student', 'name avatarUrl').sort({ createdAt: -1 });
}
