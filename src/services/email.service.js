import { sendEmail } from '../integrations/email.client.js';
import { verificationEmail } from '../emails/templates/verify-email.js';
import { resetPasswordEmail } from '../emails/templates/reset-password.js';
import { sessionBookedEmail } from '../emails/templates/session-booked.js';
import {
  onboardingMessageEmail,
  onboardingApprovedEmail,
  onboardingInterviewCompleteEmail,
  onboardingInterviewScheduledEmail,
  onboardingRejectedEmail,
} from '../emails/templates/onboarding-update.js';

export async function sendResetPasswordEmail(to, { name, resetUrl }) {
  return sendEmail({ to, subject: 'Reset your Lumoro password', html: resetPasswordEmail({ name, resetUrl }) });
}

export async function sendVerificationEmail(to, { name, verificationUrl }) {
  return sendEmail({ to, subject: 'Verify your Lumoro email', html: verificationEmail({ name, verificationUrl }) });
}

export async function sendSessionBookedEmail(to, data) {
  return sendEmail({ to, subject: 'Your Lumoro session is booked', html: sessionBookedEmail(data) });
}

export async function sendOnboardingMessageEmail(to, data) {
  return sendEmail({ to, subject: 'Update on your Lumoro teacher application', html: onboardingMessageEmail(data) });
}

export async function sendOnboardingApprovedEmail(to, data) {
  return sendEmail({ to, subject: "You're verified on Lumoro!", html: onboardingApprovedEmail(data) });
}

export async function sendOnboardingInterviewScheduledEmail(to, data) {
  return sendEmail({
    to,
    subject: 'Your Lumoro onboarding interview is scheduled',
    html: onboardingInterviewScheduledEmail(data),
  });
}

export async function sendOnboardingInterviewCompleteEmail(to, data) {
  return sendEmail({
    to,
    subject: 'You passed your Lumoro teacher interview',
    html: onboardingInterviewCompleteEmail(data),
  });
}

export async function sendOnboardingRejectedEmail(to, data) {
  return sendEmail({ to, subject: 'Update on your Lumoro application', html: onboardingRejectedEmail(data) });
}
