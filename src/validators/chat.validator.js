import { z } from 'zod';

export const sendMessageSchema = z.object({
  text: z.string().max(4000).optional(),
  imageUrl: z.string().url().optional().or(z.literal('')),
});

export const startTeacherStudentSchema = z.object({
  otherUserId: z.string().min(1),
});

export const markReadSchema = z.object({
  kind: z.enum(['teacher_student', 'help_center']),
});
