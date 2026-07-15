import { z } from 'zod';

export const requestFreeTrialSchema = z.object({
  teacherId: z.string().min(1),
  message: z.string().max(1000).optional(),
});

export const acceptSessionSchema = z.object({
  scheduledAt: z.string().min(1),
  meetLink: z.string().url().optional().or(z.literal('')),
});

export const setMeetLinkSchema = z.object({
  meetLink: z.string().url(),
});

export const bookPaidSessionSchema = z.object({
  subscriptionId: z.string().min(1),
  scheduledAt: z.string().min(1),
  meetLink: z.string().url(),
});
