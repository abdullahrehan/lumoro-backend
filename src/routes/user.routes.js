import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { upload } from '../middlewares/upload.middleware.js';
import { updateProfileSchema, changePasswordSchema } from '../validators/user.validator.js';
import {
  updateProfile,
  uploadAvatar,
  changePassword,
  disconnectGoogleCalendar,
} from '../controllers/user.controller.js';

const router = Router();

router.use(requireAuth);
router.patch('/me', validateBody(updateProfileSchema), updateProfile);
router.post('/me/avatar', upload.single('avatar'), uploadAvatar);
router.post('/me/change-password', validateBody(changePasswordSchema), changePassword);
router.post('/me/google-calendar/disconnect', disconnectGoogleCalendar);

export default router;
