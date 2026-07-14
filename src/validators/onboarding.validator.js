import { z } from 'zod';

export const teacherDocumentsSchema = z.object({
  bio: z.string().max(2000).optional(),
  education: z.array(z.object({ degree: z.string(), institute: z.string(), year: z.string().optional() })).optional(),
  higherEducationName: z.string().max(200).optional(),
  experienceYears: z.number().min(0).max(60).optional(),
  institutesTaught: z.array(z.string()).optional(),
  referral: z.object({ name: z.string().optional(), email: z.string().email().optional().or(z.literal('')) }).optional(),
  subjects: z.array(z.string()).min(1, 'Select at least one subject').optional(),
  examBoards: z.array(z.string()).optional(),
  agesTaught: z.array(z.string()).optional(),
  country: z.string().optional(),
});

export const teacherIntroVideoSchema = z.object({
  introVideoUrl: z.string().url('Provide a valid video URL'),
});

export const teacherGigSchema = z.object({
  title: z.string().min(3).max(120),
  subject: z.string().min(1),
  shortDescription: z.string().max(300).optional(),
  longDescription: z.string().max(3000).optional(),
  keywords: z.array(z.string()).optional(),
  images: z.array(z.string()).optional(),
  videos: z.array(z.string()).optional(),
  monthlyPrice: z.number().min(0),
  offersFreeTrial: z.boolean().optional(),
  lecturesPerMonth: z.number().min(1).max(60),
  availability: z
    .array(z.object({ day: z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']), start: z.string(), end: z.string() }))
    .optional(),
  offDays: z.array(z.string()).optional(),
  packageInclusions: z.array(z.string()).optional(),
});

export const teacherPayoutSchema = z.object({
  method: z.enum(['dummy_bank', 'stripe', 'paypal']),
  accountName: z.string().optional(),
  accountNumber: z.string().optional(),
  details: z.string().optional(),
});

export const studentOnboardingSchema = z.object({
  age: z.number().min(3).max(25).optional(),
  className: z.string().max(100).optional(),
  institute: z.string().max(200).optional(),
});

export const scheduleInterviewSchema = z.object({
  scheduledAt: z.string().datetime().or(z.string().min(1)),
  meetingUrl: z.string().url(),
});

export const rejectTeacherSchema = z.object({
  reason: z.string().min(1).max(1000),
});
