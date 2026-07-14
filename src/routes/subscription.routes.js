import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { createSubscriptionSchema } from '../validators/subscription.validator.js';
import {
  createSubscriptionHandler,
  cancelSubscriptionHandler,
  listSubscriptions,
} from '../controllers/subscription.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/', listSubscriptions);
router.post('/', requireRole('student'), validateBody(createSubscriptionSchema), createSubscriptionHandler);
router.post('/:id/cancel', cancelSubscriptionHandler);

export default router;
