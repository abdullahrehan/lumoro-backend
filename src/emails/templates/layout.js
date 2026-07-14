const COLORS = {
  navy: '#1e3a5f',
  gold: '#f4b740',
  azure: '#3b82f6',
  snow: '#f8fafc',
  ink: '#111827',
  inkMuted: '#6b7280',
};

export function emailLayout({ preheader = '', title, bodyHtml, ctaLabel, ctaUrl }) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
  </head>
  <body style="margin:0;padding:0;background:${COLORS.snow};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif;">
    <span style="display:none;max-height:0;overflow:hidden;">${preheader}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.snow};padding:32px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:20px;box-shadow:0 2px 8px rgba(30,58,95,0.06);overflow:hidden;">
            <tr>
              <td style="background:${COLORS.navy};padding:20px 32px;">
                <img src="cid:lumoro-logo" alt="Lumoro" width="28" height="24" style="display:inline-block;vertical-align:middle;" />
                <span style="color:#ffffff;font-size:20px;font-weight:700;letter-spacing:-0.01em;vertical-align:middle;margin-left:8px;">Lumoro</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;color:${COLORS.ink};font-size:16px;line-height:1.6;">
                <h1 style="font-size:22px;font-weight:700;margin:0 0 16px;color:${COLORS.ink};">${title}</h1>
                ${bodyHtml}
                ${ctaUrl ? `
                <div style="margin-top:28px;">
                  <a href="${ctaUrl}" style="display:inline-block;background:${COLORS.navy};color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:999px;font-weight:600;font-size:15px;">${ctaLabel || 'View'}</a>
                </div>` : ''}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;background:${COLORS.snow};color:${COLORS.inkMuted};font-size:12px;">
                Quality online education made affordable. &copy; ${new Date().getFullYear()} Lumoro.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
