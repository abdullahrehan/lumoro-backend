import { emailLayout } from './layout.js';

export function onboardingMessageEmail({ name, message, dashboardUrl }) {
  return emailLayout({
    title: 'Update on your teacher application',
    preheader: 'The Lumoro team sent you a message',
    bodyHtml: `<p>Hi ${name},</p><p>${message}</p>`,
    ctaLabel: 'View onboarding',
    ctaUrl: dashboardUrl,
  });
}

export function onboardingApprovedEmail({ name, dashboardUrl }) {
  return emailLayout({
    title: "You're verified! Welcome to Lumoro",
    preheader: 'Your teacher application was approved',
    bodyHtml: `<p>Hi ${name},</p><p>Congratulations — your teacher application has been approved. You can now access your dashboard, manage your gig, and start teaching students on Lumoro.</p>`,
    ctaLabel: 'Go to dashboard',
    ctaUrl: dashboardUrl,
  });
}

export function onboardingInterviewScheduledEmail({ name, scheduledAt, meetingUrl, onboardingUrl }) {
  const when = scheduledAt
    ? new Date(scheduledAt).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    : 'the scheduled time';

  return emailLayout({
    title: 'Your onboarding interview is scheduled',
    preheader: 'Your Lumoro teacher interview time and meeting link are ready',
    bodyHtml: `<p>Hi ${name},</p><p>Your Lumoro onboarding interview has been scheduled for <strong>${when}</strong>.</p><p>Meeting link: <a href="${meetingUrl}">${meetingUrl}</a></p><p>You can also view this from your onboarding page.</p>`,
    ctaLabel: 'View onboarding',
    ctaUrl: onboardingUrl,
  });
}

export function onboardingInterviewCompleteEmail({ name, onboardingUrl }) {
  return emailLayout({
    title: 'Your interview is complete',
    preheader: 'You passed your Lumoro teacher interview',
    bodyHtml: `<p>Hi ${name},</p><p>Great news — your Lumoro teacher interview has been completed successfully.</p><p>You can now continue your onboarding. Next, add your intro video, then create your teaching gig with your subject, pricing, availability, and package details.</p>`,
    ctaLabel: 'Continue onboarding',
    ctaUrl: onboardingUrl,
  });
}

export function onboardingRejectedEmail({ name }) {
  return emailLayout({
    title: 'Update on your application',
    preheader: 'An update on your Lumoro teacher application',
    bodyHtml: `<p>Hi ${name},</p><p>Thank you for your interest in teaching on Lumoro. After careful review, we're sorry to say we cannot proceed with your application at this time.</p>`,
  });
}
