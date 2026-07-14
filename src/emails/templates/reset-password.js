import { emailLayout } from './layout.js';

export function resetPasswordEmail({ name, resetUrl }) {
  return emailLayout({
    title: 'Reset your password',
    preheader: 'Reset your Lumoro password',
    bodyHtml: `<p>Hi ${name},</p><p>We received a request to reset your Lumoro password. This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>`,
    ctaLabel: 'Reset password',
    ctaUrl: resetUrl,
  });
}
