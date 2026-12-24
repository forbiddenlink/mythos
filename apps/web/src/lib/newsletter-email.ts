/**
 * Shared pieces of the newsletter emails (sign-up confirmation and weekly
 * digest): UTM tagging, the support line and the optional postal address.
 * Pure, so both email builders and their tests can import it.
 */

const SITE_HOST = "mythosatlas.com";

/**
 * Subject line of the confirmation email. The sign-up form shows it so readers
 * know which message to look for.
 */
export const CONFIRMATION_SUBJECT = "Confirm your Mythos Atlas weekly myth";

/** Where the support line points. */
export const SUPPORT_URL = "https://mythosatlas.com/support";

/** One warm sentence for the digest footer. No guilt, no ask beyond the link. */
export const SUPPORT_LINK_TEXT = "supporting the project";

export const SUPPORT_LINE = `Enjoying the weekly myth? You can help keep Mythos Atlas going by ${SUPPORT_LINK_TEXT}.`;

/**
 * Adds utm_source=newsletter, utm_medium=email and utm_campaign to a
 * mythosatlas.com link, after any existing parameters (so a signed `token`
 * stays first and unchanged). Anything that is not a mythosatlas.com URL, such
 * as the Resend unsubscribe placeholder, is returned as is.
 */
export function tagEmailUrl(url: string, campaign: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (parsed.hostname !== SITE_HOST) return url;
  parsed.searchParams.set("utm_source", "newsletter");
  parsed.searchParams.set("utm_medium", "email");
  parsed.searchParams.set("utm_campaign", campaign);
  return parsed.toString();
}

/**
 * Physical mailing address for the email footer (CAN-SPAM). Null when
 * NEWSLETTER_POSTAL_ADDRESS is unset or blank, so nothing is rendered.
 */
export function getNewsletterPostalAddress(
  env: Readonly<Record<string, string | undefined>> = process.env,
): string | null {
  return env.NEWSLETTER_POSTAL_ADDRESS?.trim() || null;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const SERIF = "Georgia,'Times New Roman',serif";

/** Body paragraph. `html` is trusted markup: escape any catalog text first. */
export function emailParagraph(html: string): string {
  return `<p class="ma-ink" style="margin:0 0 18px;font-family:${SERIF};font-size:17px;line-height:1.65;color:#151b24">${html}</p>`;
}

export function emailButton(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0"><tr><td class="ma-button" bgcolor="#152650" style="background-color:#152650;border-radius:4px"><a class="ma-button-text" href="${escapeHtml(href)}" style="display:inline-block;padding:14px 24px;font-family:${SERIF};font-size:17px;line-height:20px;font-weight:bold;color:#f1eee7;text-decoration:none">${escapeHtml(label)}</a></td></tr></table>`;
}

export function emailLink(href: string, label: string): string {
  return `<a class="ma-link" href="${escapeHtml(href)}" style="color:#8a4b00;text-decoration:underline">${escapeHtml(label)}</a>`;
}

/** Small print under the closing rule. `html` is trusted markup. */
export function emailFootnote(html: string): string {
  return `<p class="ma-muted" style="margin:0 0 12px;font-family:${SERIF};font-size:14px;line-height:1.6;color:#464d59">${html}</p>`;
}

/**
 * The printed-atlas frame shared by both newsletter emails: a running head over
 * a double rule, the title, then the body. Email clients need tables and inline
 * styles; the classes only carry the dark palette. `bodyHtml` and `footerHtml`
 * are trusted markup, the other fields are escaped here.
 */
export function emailLayout(parts: {
  title: string;
  previewText: string;
  runningHead: string;
  bodyHtml: string;
  footerHtml: string;
}): string {
  const title = escapeHtml(parts.title);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${title}</title>
<style>
@media (prefers-color-scheme: dark) {
.ma-page { background-color: #040915 !important; }
.ma-sheet, .ma-plate { background-color: #0a1121 !important; }
.ma-plate { border-color: #f0a646 !important; }
.ma-ink { color: #e9e4da !important; }
.ma-muted, .ma-footer p { color: #a4abb6 !important; }
.ma-link { color: #f0a646 !important; }
.ma-rule { border-color: #f0a646 !important; }
.ma-button { background-color: #f0a646 !important; }
.ma-button-text { color: #040915 !important; }
}
@media (max-width: 480px) { .ma-pad { padding-left: 22px !important; padding-right: 22px !important; } }
</style>
</head>
<body class="ma-page" style="margin:0;padding:0;background-color:#f8f5ef">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(parts.previewText)}</div>
<table role="presentation" class="ma-page" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f8f5ef" style="background-color:#f8f5ef"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="ma-sheet" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fdfcf8" style="max-width:600px;background-color:#fdfcf8"><tr><td class="ma-pad" align="left" style="padding:30px 40px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td class="ma-ink ma-rule" align="left" style="padding:0 0 10px;border-bottom:4px double #dc932e;font-family:${SERIF};font-size:20px;line-height:26px;font-weight:bold;color:#152650">Mythos Atlas</td>
<td class="ma-muted ma-rule" align="right" style="padding:0 0 10px;border-bottom:4px double #dc932e;font-family:${SERIF};font-size:15px;line-height:26px;font-style:italic;color:#464d59">${escapeHtml(parts.runningHead)}</td>
</tr></table>
<h1 class="ma-ink" style="margin:28px 0 16px;font-family:${SERIF};font-size:32px;line-height:1.2;font-weight:bold;color:#152650">${title}</h1>
${parts.bodyHtml}
<div class="ma-rule" style="margin:30px 0 20px;border-top:1px solid #dc932e;font-size:1px;line-height:1px">&nbsp;</div>
<div class="ma-footer" style="font-family:${SERIF}">
${parts.footerHtml}
</div>
</td></tr></table>
</td></tr></table>
</body>
</html>`;
}
