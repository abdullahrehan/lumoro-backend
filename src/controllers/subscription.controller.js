import { asyncHandler } from '../utils/async-handler.js';
import { ok, created } from '../utils/api-response.js';
import { createSubscription, cancelSubscription, listMySubscriptions } from '../services/subscription.service.js';

export const createSubscriptionHandler = asyncHandler(async (req, res) => {
  const subscription = await createSubscription(req.user.id, req.body.teacherId);
  created(res, { subscription });
});

export const cancelSubscriptionHandler = asyncHandler(async (req, res) => {
  const subscription = await cancelSubscription(req.user.id, req.params.id);
  ok(res, { subscription });
});

export const listSubscriptions = asyncHandler(async (req, res) => {
  const subscriptions = await listMySubscriptions(req.user.id, req.user.role);
  ok(res, subscriptions);
});
