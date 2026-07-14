import { z } from 'zod';

export const createSubscriptionSchema = z.object({
  teacherId: z.string().min(1),
});
