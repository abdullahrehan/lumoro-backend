import { Router } from 'express';
import { activeWebsiteAnnouncementHandler } from '../controllers/announcement.controller.js';

const router = Router();
router.get('/active', activeWebsiteAnnouncementHandler);

export default router;
