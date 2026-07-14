import { emailLayout } from './layout.js';

export function verificationEmail({ name, verificationUrl }) {
  return emailLayout({
    title: 'Verify your email',
    preheader: 'Confirm your email to finish creating your Lumoro account',
    bodyHtml: `<p>Hi ${name},</p><p>Thanks for signing up for Lumoro! Please confirm your email address to activate your account. This link expires in 24 hours.</p>`,
    ctaLabel: 'Verify email',
    ctaUrl: verificationUrl,
  });
}
