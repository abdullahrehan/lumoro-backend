import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { createReviewSchema } from '../validators/review.validator.js';
import { createReviewHandler, listTeacherReviews } from '../controllers/review.controller.js';

const router = Router();

router.get('/teacher/:teacherId', listTeacherReviews);
router.post('/', requireAuth, requireRole('student'), validateBody(createReviewSchema), createReviewHandler);

export default router;
