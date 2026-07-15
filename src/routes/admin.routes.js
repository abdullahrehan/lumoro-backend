import { Router } from 'express';
import { requireAuth, requireRole, requireSuperAdmin } from '../middlewares/auth.middleware.js';
import { validateBody, validateQuery } from '../middlewares/validate.middleware.js';
import {
  listUsersSchema,
  holdUserSchema,
  setAdminRoleSchema,
  listAnnouncementsSchema,
  createAnnouncementSchema,
} from '../validators/admin.validator.js';
import { scheduleInterviewSchema, rejectTeacherSchema } from '../validators/onboarding.validator.js';
import {
  listUsersHandler,
  getUserHandler,
  holdUserHandler,
  deleteUserHandler,
  setAdminRoleHandler,
  dashboardStatsHandler,
  onboardingQueueHandler,
  scheduleInterviewHandler,
  completeInterviewHandler,
  rejectTeacherHandler,
  onboardingConversationHandler,
  userConversationHandler,
  helpCenterConversationsHandler,
  listAnnouncementsHandler,
  createAnnouncementHandler,
  activateAnnouncementHandler,
  deleteAnnouncementHandler,
} from '../controllers/admin.controller.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/stats', dashboardStatsHandler);
router.get('/users', validateQuery(listUsersSchema), listUsersHandler);
router.get('/users/:id', getUserHandler);
router.post('/users/:id/conversation', userConversationHandler);
router.patch('/users/:id/hold', validateBody(holdUserSchema), holdUserHandler);
router.delete('/users/:id', deleteUserHandler);
router.patch('/users/:id/admin-role', requireSuperAdmin, validateBody(setAdminRoleSchema), setAdminRoleHandler);

router.get('/announcements', validateQuery(listAnnouncementsSchema), listAnnouncementsHandler);
router.post('/announcements', validateBody(createAnnouncementSchema), createAnnouncementHandler);
router.patch('/announcements/:id/activate', activateAnnouncementHandler);
router.delete('/announcements/:id', deleteAnnouncementHandler);

router.get('/onboarding/queue', onboardingQueueHandler);
router.post('/onboarding/:teacherProfileId/interview', validateBody(scheduleInterviewSchema), scheduleInterviewHandler);
router.post('/onboarding/:teacherProfileId/interview/complete', completeInterviewHandler);
router.post('/onboarding/:teacherProfileId/reject', validateBody(rejectTeacherSchema), rejectTeacherHandler);
router.get('/onboarding/:teacherProfileId/conversation', onboardingConversationHandler);

router.get('/help-center/conversations', helpCenterConversationsHandler);

export default router;
