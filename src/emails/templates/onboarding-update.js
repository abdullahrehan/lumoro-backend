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

export function onboardingRejectedEmail({ name }) {
  return emailLayout({
    title: 'Update on your application',
    preheader: 'An update on your Lumoro teacher application',
    bodyHtml: `<p>Hi ${name},</p><p>Thank you for your interest in teaching on Lumoro. After careful review, we're sorry to say we cannot proceed with your application at this time.</p>`,
  });
}
