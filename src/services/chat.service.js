import { Conversation } from '../models/conversation.model.js';
import { Message } from '../models/message.model.js';
import { ConversationRead } from '../models/conversation-read.model.js';
import { User } from '../models/user.model.js';
import { AppError } from '../errors/app-error.js';
import { createNotification } from './notification.service.js';
import { sendOnboardingMessageEmail } from './email.service.js';
import { emitToUser, emitToRole } from '../realtime/io.js';
import { env } from '../config/env.js';

const BADGE_KINDS = ['teacher_student', 'help_center'];

async function conversationsForBadge(userId, role, kind) {
  if (role === 'admin') {
    return kind === 'help_center'
      ? Conversation.find({ kind: { $in: ['help_center', 'onboarding'] } }, '_id kind createdAt')
      : [];
  }
  return Conversation.find({ participants: userId, kind }, '_id kind createdAt');
}

export async function listMyConversations(userId) {
  return Conversation.find({ participants: userId })
    .populate('participants', 'name avatarUrl role')
    .sort({ lastMessageAt: -1 });
}

export async function getConversationMessages(userId, conversationId, { isAdmin = false } = {}) {
  const filter = isAdmin ? { _id: conversationId } : { _id: conversationId, participants: userId };
  const conversation = await Conversation.findOne(filter).populate('participants', 'name avatarUrl role');
  if (!conversation) throw AppError.notFound('Conversation not found');
  const messages = await Message.find({ conversation: conversationId }).sort({ createdAt: 1 });
  return { conversation, messages };
}

export async function sendMessage(userId, conversationId, { text, imageUrl }, { isAdmin = false } = {}) {
  const filter = isAdmin ? { _id: conversationId } : { _id: conversationId, participants: userId };
  const conversation = await Conversation.findOne(filter);
  if (!conversation) throw AppError.notFound('Conversation not found');

  const message = await Message.create({ conversation: conversationId, sender: userId, text: text || '', imageUrl: imageUrl || '' });
  conversation.lastMessageAt = new Date();
  conversation.lastMessagePreview = text ? text.slice(0, 140) : 'Sent an image';
  await conversation.save();

  const recipients = conversation.participants.filter((p) => p.toString() !== userId);
  const notificationLink =
    conversation.kind === 'help_center'
      ? '/dashboard/help-center'
      : conversation.kind === 'onboarding'
        ? '/onboarding/teacher'
        : `/dashboard/chat/${conversationId}`;

  await Promise.all(
    recipients.map((recipientId) =>
      createNotification({
        user: recipientId,
        type: 'chat_message',
        title: 'New message',
        message: conversation.lastMessagePreview,
        link: notificationLink,
      })
    )
  );

  if (conversation.kind === 'onboarding' && isAdmin && text) {
    const teacherId = recipients[0];
    const teacherUser = teacherId && (await User.findById(teacherId));
    if (teacherUser) {
      // Email is a best-effort side notification — a delivery failure (rate limit, unverified
      // domain, etc.) must never block the message itself from being sent/saved/broadcast.
      sendOnboardingMessageEmail(teacherUser.email, {
        name: teacherUser.name,
        message: text,
        dashboardUrl: `${env.clientBaseUrl}/onboarding/teacher`,
      }).catch((err) => console.error('[chat] onboarding message email failed:', err));
    }
  }

  const socketPayload = { conversationId: conversationId.toString(), kind: conversation.kind, senderId: userId, message };
  emitToUser(userId, 'chat:message', socketPayload);
  recipients.forEach((recipientId) => emitToUser(recipientId.toString(), 'chat:message', socketPayload));
  if ((conversation.kind === 'help_center' || conversation.kind === 'onboarding') && !isAdmin) {
    emitToRole('admin', 'chat:message', socketPayload);
  }

  return message;
}

export async function startHelpCenterConversation(userId) {
  let conversation = await Conversation.findOne({ kind: 'help_center', participants: userId });
  if (!conversation) {
    conversation = await Conversation.create({ kind: 'help_center', participants: [userId] });
  }
  return conversation;
}

export async function startAdminHelpCenterConversation(adminId, targetUserId) {
  if (adminId === targetUserId) throw AppError.badRequest('You cannot open a help center conversation with yourself');

  const targetUser = await User.findById(targetUserId);
  if (!targetUser) throw AppError.notFound('User not found');

  return startHelpCenterConversation(targetUserId);
}

export async function startTeacherOnboardingConversation(userId) {
  let conversation = await Conversation.findOne({ kind: 'onboarding', participants: userId });
  if (!conversation) {
    conversation = await Conversation.create({ kind: 'onboarding', participants: [userId] });
  }
  return conversation;
}

export async function startTeacherStudentConversation(userId, otherUserId) {
  if (userId === otherUserId) throw AppError.badRequest('You cannot message yourself');

  const [userA, userB] = await Promise.all([User.findById(userId), User.findById(otherUserId)]);
  if (!userA || !userB) throw AppError.notFound('User not found');

  const validPair = (userA.role === 'teacher' && userB.role === 'student') || (userA.role === 'student' && userB.role === 'teacher');
  if (!validPair) throw AppError.forbidden('You can only message a teacher or student');

  let conversation = await Conversation.findOne({
    kind: 'teacher_student',
    participants: { $all: [userId, otherUserId] },
  });
  if (!conversation) {
    const teacher = userA.role === 'teacher' ? userA._id : userB._id;
    const student = userA.role === 'student' ? userA._id : userB._id;
    conversation = await Conversation.create({ kind: 'teacher_student', participants: [userId, otherUserId], teacher, student });
  }
  return conversation;
}

export async function getUnreadCounts(userId, role) {
  const counts = { teacher_student: 0, help_center: 0 };
  const kinds = role === 'admin' ? ['help_center'] : BADGE_KINDS;

  for (const kind of kinds) {
    const conversations = await conversationsForBadge(userId, role, kind);
    if (!conversations.length) continue;

    const reads = await ConversationRead.find({ user: userId, conversation: { $in: conversations.map((c) => c._id) } });
    const readMap = new Map(reads.map((r) => [r.conversation.toString(), r.lastReadAt]));

    const unreadPerConversation = await Promise.all(
      conversations.map((conv) =>
        Message.countDocuments({
          conversation: conv._id,
          sender: { $ne: userId },
          createdAt: { $gt: readMap.get(conv._id.toString()) || conv.createdAt },
        })
      )
    );
    counts[kind] = unreadPerConversation.reduce((sum, n) => sum + n, 0);
  }

  return counts;
}

export async function markConversationsRead(userId, role, kind) {
  if (!BADGE_KINDS.includes(kind)) throw AppError.badRequest('Invalid conversation kind');

  const conversations = await conversationsForBadge(userId, role, kind);
  const now = new Date();
  await Promise.all(
    conversations.map((conv) =>
      ConversationRead.findOneAndUpdate({ user: userId, conversation: conv._id }, { lastReadAt: now }, { upsert: true })
    )
  );

  return getUnreadCounts(userId, role);
}

export async function listHelpCenterConversationsForAdmin() {
  return Conversation.find({ kind: { $in: ['help_center', 'onboarding'] } })
    .populate('participants', 'name avatarUrl role')
    .sort({ lastMessageAt: -1 });
}

export async function startOnboardingConversation(adminId, teacherUserId) {
  let conversation = await Conversation.findOne({ kind: 'onboarding', participants: teacherUserId });
  if (!conversation) {
    conversation = await Conversation.create({ kind: 'onboarding', participants: [adminId, teacherUserId] });
  } else if (!conversation.participants.includes(adminId)) {
    conversation.participants.push(adminId);
    await conversation.save();
  }
  return conversation;
}
