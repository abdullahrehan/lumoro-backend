import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const devEmailDir = path.resolve(process.cwd(), 'tmp', 'emails');
const logoPath = path.resolve(process.cwd(), 'assets', 'logo.png');

// Never hit the real Gmail SMTP server from automated tests, even if real credentials are configured in .env.
const transporter =
  env.gmail.enabled && !env.isTest
    ? nodemailer.createTransport({
        service: 'gmail',
        auth: { user: env.gmail.user, pass: env.gmail.appPassword },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
      })
    : null;

function writeDevEmail({ to, subject, html }) {
  // cid: references only resolve inside a real mail client, so swap in a data URI for local preview.
  const logoDataUri = `data:image/png;base64,${fs.readFileSync(logoPath, 'base64')}`;
  const previewHtml = html.replace(/cid:lumoro-logo/g, logoDataUri);
  fs.mkdirSync(devEmailDir, { recursive: true });
  const filename = `${Date.now()}-${to.replace(/[^a-z0-9@.]/gi, '_')}.html`;
  const filePath = path.join(devEmailDir, filename);
  fs.writeFileSync(filePath, previewHtml, 'utf8');
  console.log('[email:dev] Email not actually sent.');
  console.log(`[email:dev] to=${to} subject="${subject}" saved to ${filePath}`);
  return { delivered: false, provider: 'dev-fallback', savedTo: filePath };
}

export async function sendEmail({ to, subject, html }) {
  if (transporter) {
    try {
      // Embedded as a CID attachment (not a `${apiBaseUrl}/...` URL) so the logo renders in the
      // recipient's mail client even when apiBaseUrl points at localhost or is otherwise unreachable.
      await transporter.sendMail({
        from: env.gmail.from,
        to,
        subject,
        html,
        attachments: [{ filename: 'logo.png', path: logoPath, cid: 'lumoro-logo' }],
      });
      return { delivered: true, provider: 'gmail' };
    } catch (error) {
      console.error('[email] Gmail failed to send:', error);
      if (env.nodeEnv !== 'production') {
        return writeDevEmail({ to, subject, html });
      }
      throw new Error(`Failed to send email: ${error.message || 'unknown error'}`);
    }
  }

  return writeDevEmail({ to, subject, html });
}
