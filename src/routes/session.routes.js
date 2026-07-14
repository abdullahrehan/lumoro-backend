import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import {
  requestFreeTrialSchema,
  acceptSessionSchema,
  setMeetLinkSchema,
  bookPaidSessionSchema,
} from '../validators/session.validator.js';
import {
  requestFreeTrialHandler,
  acceptSession,
  rejectSession,
  bookPaidSessionHandler,
  setMeetLinkHandler,
  completeSession,
  listSessions,
} from '../controllers/session.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/', listSessions);
router.post('/free-trial/request', requireRole('student'), validateBody(requestFreeTrialSchema), requestFreeTrialHandler);
router.post('/:id/accept', requireRole('teacher'), validateBody(acceptSessionSchema), acceptSession);
router.post('/:id/reject', requireRole('teacher'), rejectSession);
router.post('/book-paid', requireRole('student'), validateBody(bookPaidSessionSchema), bookPaidSessionHandler);
router.post('/:id/meet-link', requireRole('teacher'), validateBody(setMeetLinkSchema), setMeetLinkHandler);
router.post('/:id/complete', requireRole('teacher'), completeSession);

export default router;
