import { asyncHandler } from '../utils/async-handler.js';
import { ok } from '../utils/api-response.js';
import { listNotifications, unreadCount, markAsRead, markAllAsRead } from '../services/notification.service.js';

export const listMyNotifications = asyncHandler(async (req, res) => {
  const [items, count] = await Promise.all([listNotifications(req.user.id), unreadCount(req.user.id)]);
  ok(res, items, { unreadCount: count });
});

export const markOneRead = asyncHandler(async (req, res) => {
  const notification = await markAsRead(req.user.id, req.params.id);
  ok(res, { notification });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await markAllAsRead(req.user.id);
  ok(res, { message: 'All notifications marked as read' });
});
