import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { upload } from '../middlewares/upload.middleware.js';
import { sendMessageSchema, startTeacherStudentSchema, markReadSchema } from '../validators/chat.validator.js';
import {
  listConversations,
  getMessages,
  postMessage,
  uploadChatImage,
  startHelpCenter,
  startTeacherStudent,
  startOnboarding,
  unreadCounts,
  markRead,
} from '../controllers/chat.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/conversations', listConversations);
router.get('/conversations/:id/messages', getMessages);
router.post('/conversations/:id/messages', validateBody(sendMessageSchema), postMessage);
router.post('/upload-image', upload.single('image'), uploadChatImage);
router.post('/help-center/start', startHelpCenter);
router.post('/teacher-student/start', validateBody(startTeacherStudentSchema), startTeacherStudent);
router.post('/onboarding/start', requireRole('teacher'), startOnboarding);
router.get('/unread-counts', unreadCounts);
router.post('/mark-read', validateBody(markReadSchema), markRead);

export default router;
