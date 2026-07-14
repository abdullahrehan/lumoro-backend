import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { upload } from '../middlewares/upload.middleware.js';
import {
  teacherDocumentsSchema,
  teacherIntroVideoSchema,
  teacherGigSchema,
  teacherPayoutSchema,
  studentOnboardingSchema,
} from '../validators/onboarding.validator.js';
import {
  teacherStatus,
  teacherDocuments,
  teacherUploadFile,
  teacherIntroVideo,
  teacherGig,
  teacherPayout,
  teacherAgreeTerms,
  studentOnboarding,
} from '../controllers/onboarding.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/teacher/status', requireRole('teacher'), teacherStatus);
router.put('/teacher/documents', requireRole('teacher'), validateBody(teacherDocumentsSchema), teacherDocuments);
router.post('/teacher/upload/:field', requireRole('teacher'), upload.single('file'), teacherUploadFile);
router.put('/teacher/intro-video', requireRole('teacher'), validateBody(teacherIntroVideoSchema), teacherIntroVideo);
router.put('/teacher/gig', requireRole('teacher'), validateBody(teacherGigSchema), teacherGig);
router.put('/teacher/payout', requireRole('teacher'), validateBody(teacherPayoutSchema), teacherPayout);
router.post('/teacher/agree-terms', requireRole('teacher'), teacherAgreeTerms);

router.put('/student', requireRole('student'), validateBody(studentOnboardingSchema), studentOnboarding);

export default router;
