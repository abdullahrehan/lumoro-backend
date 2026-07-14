import { asyncHandler } from '../utils/async-handler.js';
import { ok } from '../utils/api-response.js';
import { getActiveWebsiteAnnouncement } from '../services/announcement.service.js';

export const activeWebsiteAnnouncementHandler = asyncHandler(async (req, res) => {
  const announcement = await getActiveWebsiteAnnouncement();
  ok(res, { announcement });
});
