import { z } from 'zod';

const csv = () => z.string().optional().transform((v) => (v ? v.split(',').filter(Boolean) : undefined));

export const searchTeachersSchema = z.object({
  q: z.string().optional(),
  subject: csv(),
  examBoard: csv(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  minRating: z.coerce.number().optional(),
  freeTrialOnly: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(50).default(12),
});
