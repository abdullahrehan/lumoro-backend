import { z } from 'zod';

export const listUsersSchema = z.object({
  role: z.enum(['student', 'teacher', 'admin']).optional(),
  q: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export const holdUserSchema = z
  .object({
    held: z.boolean(),
    reason: z.string().max(500).optional(),
  })
  .refine((data) => !data.held || Boolean(data.reason?.trim()), {
    message: 'A reason is required to hold an account',
    path: ['reason'],
  });

export const setAdminRoleSchema = z.object({
  makeAdmin: z.boolean(),
});

export const listAnnouncementsSchema = z.object({
  kind: z.enum(['website', 'user']),
});

export const createAnnouncementSchema = z.object({
  kind: z.enum(['website', 'user']),
  title: z.string().min(1).max(150),
  message: z.string().min(1).max(1000),
  targetRole: z.enum(['all', 'student', 'teacher']).optional(),
});
