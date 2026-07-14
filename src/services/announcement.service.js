import { Announcement } from '../models/announcement.model.js';
import { broadcastNotification } from './notification.service.js';
import { AppError } from '../errors/app-error.js';

export async function listAnnouncements(kind) {
  return Announcement.find({ kind }).sort({ createdAt: -1 });
}

export async function createWebsiteAnnouncement(adminId, { title, message }) {
  await Announcement.updateMany({ kind: 'website', active: true }, { active: false });
  return Announcement.create({ kind: 'website', title, message, active: true, createdBy: adminId });
}

export async function createUserAnnouncement(adminId, { title, message, targetRole }) {
  const announcement = await Announcement.create({
    kind: 'user',
    title,
    message,
    targetRole: targetRole || 'all',
    createdBy: adminId,
  });
  const notified = await broadcastNotification({ title, message, role: targetRole });
  return { announcement, notified };
}

export async function activateWebsiteAnnouncement(id) {
  const announcement = await Announcement.findOne({ _id: id, kind: 'website' });
  if (!announcement) throw AppError.notFound('Announcement not found');
  await Announcement.updateMany({ kind: 'website', active: true }, { active: false });
  announcement.active = true;
  await announcement.save();
  return announcement;
}

export async function deleteAnnouncement(id) {
  const deleted = await Announcement.findByIdAndDelete(id);
  if (!deleted) throw AppError.notFound('Announcement not found');
  return deleted;
}

export async function getActiveWebsiteAnnouncement() {
  return Announcement.findOne({ kind: 'website', active: true });
}
