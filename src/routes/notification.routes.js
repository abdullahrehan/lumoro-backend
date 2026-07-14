import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { listMyNotifications, markOneRead, markAllRead } from '../controllers/notification.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/', listMyNotifications);
router.post('/:id/read', markOneRead);
router.post('/read-all', markAllRead);

export default router;
