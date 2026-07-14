import { asyncHandler } from '../utils/async-handler.js';
import { ok, created } from '../utils/api-response.js';
import { uploadFile } from '../integrations/cloudinary.client.js';
import { AppError } from '../errors/app-error.js';
import {
  listMyConversations,
  getConversationMessages,
  sendMessage,
  startHelpCenterConversation,
  startTeacherStudentConversation,
  startTeacherOnboardingConversation,
  getUnreadCounts,
  markConversationsRead,
} from '../services/chat.service.js';

export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await listMyConversations(req.user.id);
  ok(res, conversations);
});

export const getMessages = asyncHandler(async (req, res) => {
  const { conversation, messages } = await getConversationMessages(req.user.id, req.params.id, {
    isAdmin: req.user.role === 'admin',
  });
  ok(res, { conversation, messages });
});

export const postMessage = asyncHandler(async (req, res) => {
  const message = await sendMessage(req.user.id, req.params.id, req.body, { isAdmin: req.user.role === 'admin' });
  created(res, { message });
});

export const uploadChatImage = asyncHandler(async (req, res) => {
  if (!req.file) throw AppError.badRequest('No file uploaded');
  const { url } = await uploadFile(req.file, `chat/${req.user.id}`);
  ok(res, { url });
});

export const startHelpCenter = asyncHandler(async (req, res) => {
  const conversation = await startHelpCenterConversation(req.user.id);
  ok(res, { conversation });
});

export const startTeacherStudent = asyncHandler(async (req, res) => {
  const conversation = await startTeacherStudentConversation(req.user.id, req.body.otherUserId);
  ok(res, { conversation });
});

export const startOnboarding = asyncHandler(async (req, res) => {
  const conversation = await startTeacherOnboardingConversation(req.user.id);
  ok(res, { conversation });
});

export const unreadCounts = asyncHandler(async (req, res) => {
  const counts = await getUnreadCounts(req.user.id, req.user.role);
  ok(res, counts);
});

export const markRead = asyncHandler(async (req, res) => {
  const counts = await markConversationsRead(req.user.id, req.user.role, req.body.kind);
  ok(res, counts);
});
