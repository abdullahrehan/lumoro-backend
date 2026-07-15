import { TeacherProfile } from '../models/teacher-profile.model.js';
import { StudentProfile } from '../models/student-profile.model.js';
import { User } from '../models/user.model.js';
import { AppError } from '../errors/app-error.js';
import { createNotification } from './notification.service.js';
import {
  sendOnboardingApprovedEmail,
  sendOnboardingInterviewCompleteEmail,
  sendOnboardingInterviewScheduledEmail,
  sendOnboardingRejectedEmail,
} from './email.service.js';
import { env } from '../config/env.js';

function sendOnboardingEmailBestEffort(sendEmail, context) {
  try {
    Promise.resolve(sendEmail()).catch((err) => console.error(`[onboarding] ${context} email failed:`, err));
  } catch (err) {
    console.error(`[onboarding] ${context} email failed:`, err);
  }
}

async function getTeacherProfileOrThrow(userId) {
  const profile = await TeacherProfile.findOne({ user: userId });
  if (!profile) throw AppError.notFound('Teacher profile not found');
  return profile;
}

function assertStage(profile, expected) {
  if (profile.verification.stage !== expected) {
    throw AppError.conflict(`This step is not available at the current onboarding stage (${profile.verification.stage})`);
  }
}

const INTRO_VIDEO_EDITABLE_STAGES = new Set(['intro_video', 'gig_setup', 'payout_details', 'terms_agreement', 'complete']);

export async function getTeacherOnboardingStatus(userId) {
  return getTeacherProfileOrThrow(userId);
}

export async function submitTeacherDocuments(userId, data) {
  const profile = await getTeacherProfileOrThrow(userId);
  if (profile.verification.stage === 'documents' && profile.verification.documentsSubmitted) {
    throw AppError.conflict('Your documents have already been submitted and are awaiting review');
  }
  Object.assign(profile, data);
  profile.verification.submittedAt = new Date();
  profile.verification.documentsSubmitted = true;
  await profile.save();
  return profile;
}

export async function submitTeacherIntroVideo(userId, { introVideoUrl }) {
  const profile = await getTeacherProfileOrThrow(userId);
  if (!INTRO_VIDEO_EDITABLE_STAGES.has(profile.verification.stage)) {
    throw AppError.conflict(`This step is not available at the current onboarding stage (${profile.verification.stage})`);
  }
  profile.introVideoUrl = introVideoUrl;
  if (profile.verification.stage === 'intro_video') profile.verification.stage = 'gig_setup';
  await profile.save();
  return profile;
}

export async function submitTeacherGig(userId, gigData) {
  const profile = await getTeacherProfileOrThrow(userId);
  const isOnboarding = profile.verification.stage === 'gig_setup';
  profile.gig = { ...profile.gig.toObject(), ...gigData };
  if (isOnboarding) profile.verification.stage = 'payout_details';
  await profile.save();
  return profile;
}

export async function submitTeacherPayout(userId, payoutData) {
  const profile = await getTeacherProfileOrThrow(userId);
  const isOnboarding = profile.verification.stage === 'payout_details';
  profile.payout = { ...profile.payout.toObject(), ...payoutData };
  if (isOnboarding) profile.verification.stage = 'terms_agreement';
  await profile.save();
  return profile;
}

export async function agreeToTerms(userId) {
  const profile = await getTeacherProfileOrThrow(userId);
  assertStage(profile, 'terms_agreement');
  profile.agreedToTerms = true;
  profile.verification.stage = 'complete';
  await profile.save();

  const user = await User.findByIdAndUpdate(userId, { onboardingComplete: true }, { new: true });
  await createNotification({
    user: userId,
    type: 'onboarding_approved',
    title: "You're all set!",
    message: 'Your onboarding is complete. Welcome to your Lumoro dashboard.',
    link: '/dashboard',
  });
  sendOnboardingEmailBestEffort(
    () => sendOnboardingApprovedEmail(user.email, { name: user.name, dashboardUrl: `${env.clientBaseUrl}/dashboard` }),
    'approval'
  );
  return profile;
}

export async function submitStudentOnboarding(userId, data) {
  const profile = await StudentProfile.findOneAndUpdate(
    { user: userId },
    { $set: data },
    { new: true, upsert: true }
  );
  await User.findByIdAndUpdate(userId, { onboardingComplete: true });
  return profile;
}

// --- Admin-side actions ---

export async function scheduleInterview(teacherProfileId, { scheduledAt, meetingUrl }) {
  const profile = await TeacherProfile.findById(teacherProfileId);
  if (!profile) throw AppError.notFound('Teacher profile not found');
  profile.verification.stage = 'interview';
  profile.verification.interview = { scheduledAt: new Date(scheduledAt), meetingUrl };
  await profile.save();

  await createNotification({
    user: profile.user,
    type: 'onboarding_stage',
    title: 'Interview scheduled',
    message: `Your onboarding interview has been scheduled for ${new Date(scheduledAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}.`,
    link: '/onboarding/teacher',
  });
  const user = await User.findById(profile.user);
  if (user) {
    sendOnboardingEmailBestEffort(
      () =>
        sendOnboardingInterviewScheduledEmail(user.email, {
          name: user.name,
          scheduledAt,
          meetingUrl,
          onboardingUrl: `${env.clientBaseUrl}/onboarding/teacher`,
        }),
      'interview schedule'
    );
  }
  return profile;
}

export async function completeInterview(teacherProfileId) {
  const profile = await TeacherProfile.findById(teacherProfileId);
  if (!profile) throw AppError.notFound('Teacher profile not found');
  assertStage(profile, 'interview');
  profile.verification.stage = 'intro_video';
  await profile.save();

  await createNotification({
    user: profile.user,
    type: 'onboarding_stage',
    title: 'Interview complete',
    message: 'Great! Next, record and upload your intro video.',
    link: '/onboarding/teacher',
  });
  const user = await User.findById(profile.user);
  if (user) {
    sendOnboardingEmailBestEffort(
      () =>
        sendOnboardingInterviewCompleteEmail(user.email, {
          name: user.name,
          onboardingUrl: `${env.clientBaseUrl}/onboarding/teacher`,
        }),
      'interview complete'
    );
  }
  return profile;
}

export async function rejectTeacher(teacherProfileId, reason) {
  const profile = await TeacherProfile.findById(teacherProfileId);
  if (!profile) throw AppError.notFound('Teacher profile not found');
  profile.verification.stage = 'rejected';
  profile.verification.rejectedReason = reason;
  await profile.save();

  const user = await User.findById(profile.user);
  await createNotification({
    user: profile.user,
    type: 'onboarding_rejected',
    title: 'Application update',
    message: 'We are sorry, we cannot proceed with your application at this time.',
  });
  sendOnboardingEmailBestEffort(() => sendOnboardingRejectedEmail(user.email, { name: user.name }), 'rejection');
  return profile;
}

export async function listOnboardingQueue() {
  return TeacherProfile.find({ 'verification.stage': { $ne: 'complete' } })
    .populate('user', 'name email avatarUrl createdAt')
    .sort({ updatedAt: -1 });
}
