import { Notification } from '../models/notification.model.js';
import { User } from '../models/user.model.js';

export async function createNotification({ user, type, title, message, link = '' }) {
  return Notification.create({ user, type, title, message, link });
}

export async function listNotifications(userId, { limit = 30 } = {}) {
  return Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(limit);
}

export async function unreadCount(userId) {
  return Notification.countDocuments({ user: userId, isRead: false });
}

export async function markAsRead(userId, notificationId) {
  return Notification.findOneAndUpdate({ _id: notificationId, user: userId }, { isRead: true }, { new: true });
}

export async function markAllAsRead(userId) {
  await Notification.updateMany({ user: userId, isRead: false }, { isRead: true });
}

export async function broadcastNotification({ title, message, link = '', role }) {
  const filter = role && role !== 'all' ? { role } : {};
  const users = await User.find(filter, '_id');
  const docs = users.map((u) => ({ user: u._id, type: 'admin_broadcast', title, message, link }));
  if (docs.length) await Notification.insertMany(docs);
  return docs.length;
}
