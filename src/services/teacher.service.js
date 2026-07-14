import { TeacherProfile } from '../models/teacher-profile.model.js';
import { Review } from '../models/review.model.js';
import { AppError } from '../errors/app-error.js';

const PUBLIC_FILTER = { 'verification.stage': 'complete' };

export async function searchTeachers({ q, subject, examBoard, minPrice, maxPrice, minRating, freeTrialOnly, page, limit }) {
  const filter = { ...PUBLIC_FILTER };

  if (subject?.length) filter.subjects = { $in: subject };
  if (examBoard?.length) filter.examBoards = { $in: examBoard };
  if (minRating) filter.ratingAvg = { $gte: minRating };
  if (freeTrialOnly) filter['gig.offersFreeTrial'] = true;
  if (minPrice || maxPrice) {
    filter['gig.monthlyPrice'] = {};
    if (minPrice) filter['gig.monthlyPrice'].$gte = minPrice;
    if (maxPrice) filter['gig.monthlyPrice'].$lte = maxPrice;
  }
  if (q) {
    filter.$or = [
      { 'gig.title': { $regex: q, $options: 'i' } },
      { subjects: { $regex: q, $options: 'i' } },
      { bio: { $regex: q, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    TeacherProfile.find(filter)
      .populate('user', 'name avatarUrl')
      .sort({ ratingAvg: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    TeacherProfile.countDocuments(filter),
  ]);

  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export async function getPublicTeacherProfile(teacherProfileId) {
  const profile = await TeacherProfile.findOne({ _id: teacherProfileId, ...PUBLIC_FILTER }).populate(
    'user',
    'name avatarUrl createdAt'
  );
  if (!profile) throw AppError.notFound('Teacher not found');

  const reviews = await Review.find({ teacher: profile.user._id })
    .populate('student', 'name avatarUrl')
    .sort({ createdAt: -1 })
    .limit(20);

  return { profile, reviews };
}

export async function getTeacherProfileByUserId(userId) {
  const profile = await TeacherProfile.findOne({ user: userId });
  if (!profile) throw AppError.notFound('Teacher profile not found');
  return profile;
}
