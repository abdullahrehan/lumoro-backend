import { asyncHandler } from '../utils/async-handler.js';
import { ok, created } from '../utils/api-response.js';
import { createReview, listReviewsForTeacher } from '../services/review.service.js';

export const createReviewHandler = asyncHandler(async (req, res) => {
  const review = await createReview(req.user.id, req.body);
  created(res, { review });
});

export const listTeacherReviews = asyncHandler(async (req, res) => {
  const reviews = await listReviewsForTeacher(req.params.teacherId);
  ok(res, reviews);
});
