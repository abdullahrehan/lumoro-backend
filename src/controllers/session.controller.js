import { asyncHandler } from '../utils/async-handler.js';
import { ok, created } from '../utils/api-response.js';
import {
  requestFreeTrial,
  respondToFreeTrial,
  bookPaidSession,
  setMeetLink,
  markSessionComplete,
  listSessionsFor,
} from '../services/session.service.js';

export const requestFreeTrialHandler = asyncHandler(async (req, res) => {
  const session = await requestFreeTrial(req.user.id, req.body);
  created(res, { session });
});

export const acceptSession = asyncHandler(async (req, res) => {
  const session = await respondToFreeTrial(req.user.id, req.params.id, { accept: true, ...req.body });
  ok(res, { session });
});

export const rejectSession = asyncHandler(async (req, res) => {
  const session = await respondToFreeTrial(req.user.id, req.params.id, { accept: false });
  ok(res, { session });
});

export const bookPaidSessionHandler = asyncHandler(async (req, res) => {
  const session = await bookPaidSession(req.user.id, req.body);
  created(res, { session });
});

export const setMeetLinkHandler = asyncHandler(async (req, res) => {
  const session = await setMeetLink(req.user.id, req.params.id, req.body.meetLink);
  ok(res, { session });
});

export const completeSession = asyncHandler(async (req, res) => {
  const session = await markSessionComplete(req.user.id, req.params.id);
  ok(res, { session });
});

export const listSessions = asyncHandler(async (req, res) => {
  const sessions = await listSessionsFor(req.user.id, req.user.role, { scope: req.query.scope || 'upcoming' });
  ok(res, sessions);
});
