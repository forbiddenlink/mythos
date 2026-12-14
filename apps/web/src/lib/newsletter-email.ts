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
