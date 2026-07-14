import { emailLayout } from './layout.js';

export function sessionBookedEmail({ name, otherPartyName, scheduledAt, meetLink, dashboardUrl }) {
  const when = scheduledAt
    ? new Date(scheduledAt).toLocaleString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    : 'to be confirmed';
  return emailLayout({
    title: 'Your session is booked',
    preheader: 'A lesson has been scheduled',
    bodyHtml: `<p>Hi ${name},</p><p>Your session with <strong>${otherPartyName}</strong> is booked for <strong>${when}</strong>.</p>${meetLink ? `<p>Meeting link: <a href="${meetLink}">${meetLink}</a></p>` : '<p>The meeting link will appear on your dashboard shortly before the session.</p>'}`,
    ctaLabel: 'Go to dashboard',
    ctaUrl: dashboardUrl,
  });
}
