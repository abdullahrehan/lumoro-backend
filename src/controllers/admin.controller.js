import { asyncHandler } from '../utils/async-handler.js';
import { ok } from '../utils/api-response.js';
import { AppError } from '../errors/app-error.js';
import { TeacherProfile } from '../models/teacher-profile.model.js';
import {
  listUsers,
  getUserFullProfile,
  setUserHold,
  getDashboardStats,
  deleteUser,
  setUserAdminRole,
} from '../services/admin.service.js';
import {
  listOnboardingQueue,
  scheduleInterview,
  completeInterview,
  rejectTeacher,
} from '../services/onboarding.service.js';
import {
  listHelpCenterConversationsForAdmin,
  startAdminHelpCenterConversation,
  startOnboardingConversation,
} from '../services/chat.service.js';
import {
  listAnnouncements,
  createWebsiteAnnouncement,
  createUserAnnouncement,
  activateWebsiteAnnouncement,
  deleteAnnouncement,
} from '../services/announcement.service.js';

export const listUsersHandler = asyncHandler(async (req, res) => {
  const result = await listUsers(req.query);
  ok(res, result.items, { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages });
});

export const getUserHandler = asyncHandler(async (req, res) => {
  const data = await getUserFullProfile(req.params.id);
  ok(res, data);
});

export const holdUserHandler = asyncHandler(async (req, res) => {
  const user = await setUserHold(req.params.id, req.body.held, req.body.reason);
  ok(res, { user: user.toSafeJSON() });
});

export const deleteUserHandler = asyncHandler(async (req, res) => {
  await deleteUser(req.user, req.params.id);
  ok(res, { deleted: true });
});

export const setAdminRoleHandler = asyncHandler(async (req, res) => {
  const user = await setUserAdminRole(req.user, req.params.id, req.body.makeAdmin);
  ok(res, { user: user.toSafeJSON() });
});

export const listAnnouncementsHandler = asyncHandler(async (req, res) => {
  const announcements = await listAnnouncements(req.query.kind);
  ok(res, announcements);
});

export const createAnnouncementHandler = asyncHandler(async (req, res) => {
  const { kind, title, message, targetRole } = req.body;
  if (kind === 'website') {
    const announcement = await createWebsiteAnnouncement(req.user.id, { title, message });
    return ok(res, { announcement });
  }
  const { announcement, notified } = await createUserAnnouncement(req.user.id, { title, message, targetRole });
  ok(res, { announcement, notified });
});

export const activateAnnouncementHandler = asyncHandler(async (req, res) => {
  const announcement = await activateWebsiteAnnouncement(req.params.id);
  ok(res, { announcement });
});

export const deleteAnnouncementHandler = asyncHandler(async (req, res) => {
  await deleteAnnouncement(req.params.id);
  ok(res, { deleted: true });
});

export const dashboardStatsHandler = asyncHandler(async (req, res) => {
  const stats = await getDashboardStats();
  ok(res, stats);
});

export const onboardingQueueHandler = asyncHandler(async (req, res) => {
  const queue = await listOnboardingQueue();
  ok(res, queue);
});

export const scheduleInterviewHandler = asyncHandler(async (req, res) => {
  const profile = await scheduleInterview(req.params.teacherProfileId, req.body);
  ok(res, { profile });
});

export const completeInterviewHandler = asyncHandler(async (req, res) => {
  const profile = await completeInterview(req.params.teacherProfileId);
  ok(res, { profile });
});

export const rejectTeacherHandler = asyncHandler(async (req, res) => {
  const profile = await rejectTeacher(req.params.teacherProfileId, req.body.reason);
  ok(res, { profile });
});

export const onboardingConversationHandler = asyncHandler(async (req, res) => {
  const profile = await TeacherProfile.findById(req.params.teacherProfileId);
  if (!profile) throw AppError.notFound('Teacher profile not found');

  const conversation = await startOnboardingConversation(req.user.id, profile.user);
  ok(res, { conversationId: conversation._id });
});

export const userConversationHandler = asyncHandler(async (req, res) => {
  const conversation = await startAdminHelpCenterConversation(req.user.id, req.params.id);
  ok(res, { conversationId: conversation._id });
});

export const helpCenterConversationsHandler = asyncHandler(async (req, res) => {
  const conversations = await listHelpCenterConversationsForAdmin();
  ok(res, conversations);
});
