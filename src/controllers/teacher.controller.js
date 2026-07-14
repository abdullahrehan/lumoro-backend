import { asyncHandler } from '../utils/async-handler.js';
import { ok } from '../utils/api-response.js';
import { searchTeachers, getPublicTeacherProfile } from '../services/teacher.service.js';

export const listTeachers = asyncHandler(async (req, res) => {
  const result = await searchTeachers(req.query);
  ok(res, result.items, { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages });
});

export const getTeacher = asyncHandler(async (req, res) => {
  const { profile, reviews } = await getPublicTeacherProfile(req.params.id);
  ok(res, { profile, reviews });
});
