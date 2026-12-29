/**
 * Weekly myth digest sign-ups, stored as contacts in a Resend segment.
 *
 * Server-side only in practice (it reads secrets), but free of Next imports
 * so it can be unit-tested with a fake client.
 */
import "@/lib/zod-jitless";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { siteConfig } from "@/lib/metadata";
import {
  emailButton,
  emailFootnote,
  emailLayout,
  emailLink,
  emailParagraph,
  escapeHtml,
  CONFIRMATION_SUBJECT,
  tagEmailUrl,
} from "@/lib/newsletter-email";

/** The Resend segment the digest is sent to. Not a secret. */
export const DEFAULT_RESEND_SEGMENT_ID = "ef4d9db5-a6ff-4f30-adf3-be3576e3fe42";

export const NEWSLETTER_PLACEMENTS = [
  "footer",
  "daily_myth",
  "newsletter_page",
  "entry_closer",
  "next_steps",
  "teachers",
] as const;
export type NewsletterPlacement = (typeof NEWSLETTER_PLACEMENTS)[number];

export const newsletterRequestSchema = z.strictObject({
  email: z
    .string()
    .trim()
    .max(254)
    .pipe(z.email())
    .transform((value) => value.toLowerCase()),
  // The visitor must tick the box; anything else is not consent.
  consent: z.literal(true),
  placement: z.enum(NEWSLETTER_PLACEMENTS).optional(),
  // Honeypot: hidden from people, filled by naive bots.
  website: z.string().max(200).optional(),
});

export interface NewsletterConfig {
  apiKey: string;
  segmentId: string;
  /** Sender for the confirmation email (NEWSLETTER_FROM). */
  from: string;
}

/**
 * Null when sign-ups are not configured. Double opt-in needs to send a
 * confirmation email, so both RESEND_API_KEY and NEWSLETTER_FROM are required.
 */
export function getNewsletterConfig(
  env: Record<string, string | undefined> = process.env,
): NewsletterConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.NEWSLETTER_FROM?.trim();
  if (!apiKey || !from) return null;
  return {
    apiKey,
    segmentId: env.RESEND_SEGMENT_ID?.trim() || DEFAULT_RESEND_SEGMENT_ID,
    from,
  };
}

/**
 * Secret that signs and verifies double opt-in confirmation links.
 *
 * NEWSLETTER_CONFIRM_SECRET when set, so rotating RESEND_API_KEY no longer
 * voids pending links. When unset it falls back to the Resend key, which keeps
 * links already sent (signed with that key) valid and breaks no deploy.
 * Exactly one secret is used; there is no try-both verification.
 */
export function getNewsletterConfirmSecret(
  apiKey: string,
  env: Record<string, string | undefined> = process.env,
): string {
  return env.NEWSLETTER_CONFIRM_SECRET?.trim() || apiKey;
}

/**
 * Unsubscribe tracking depends on Resend's signed webhook. Without the secret
 * a link issued before an unsubscribe could resubscribe the reader, so
 * confirmation is disabled until it is set.
 */
export function getNewsletterWebhookSecret(
  env: Record<string, string | undefined> = process.env,
): string | null {
  return env.RESEND_WEBHOOK_SECRET?.trim() || null;
}

/**
 * The one prerequisite check for double opt-in, shared by sign-up and confirm
 * so neither can run while the other is disabled. Returns false (after logging
 * why) when RESEND_WEBHOOK_SECRET is missing; callers answer 503.
 */
export function ensureConfirmationEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (getNewsletterWebhookSecret(env)) return true;
  logger.error(
    "Newsletter confirmation disabled: RESEND_WEBHOOK_SECRET is not set, so unsubscribes cannot be tracked",
    {},
  );
  return false;
}

interface ResendResult {
  error: { message: string; statusCode?: number | null; name?: string } | null;
}

/** The Resend calls this feature makes (a subset of the SDK). */
export interface NewsletterClient {
  contacts: {
    create(payload: {
      email: string;
      unsubscribed?: boolean;
      segments?: Array<{ id: string }>;
    }): Promise<ResendResult>;
    update(payload: {
      email: string;
      unsubscribed?: boolean;
    }): Promise<ResendResult>;
    get(options: {
      email: string;
    }): Promise<
      ResendResult & { data?: { unsubscribed?: boolean | null } | null }
    >;
    segments: {
      add(options: { email: string; segmentId: string }): Promise<ResendResult>;
      list(options: { email: string; limit?: number }): Promise<
        ResendResult & {
          data?: { data: Array<{ id: string }>; has_more: boolean } | null;
        }
      >;
      remove(options: {
        email: string;
        segmentId: string;
      }): Promise<ResendResult>;
    };
  };
  emails: {
    send(payload: {
      from: string;
      to: string;
      subject: string;
      html: string;
      text: string;
    }): Promise<ResendResult>;
  };
}

export type SubscribeResult =
  { ok: true } | { ok: false; reason: "upstream_error" };

function isAlreadyExists(error: NonNullable<ResendResult["error"]>): boolean {
  return (
    error.statusCode === 409 ||
    /already exists/i.test(error.message) ||
    error.name === "conflict"
  );
}

/**
 * Good first stops for a new reader, linked from the confirmation email.
 * Each `path` must be a real route in src/app (a test checks).
 */
export const CONFIRMATION_STARTING_POINTS = [
  { path: "/stories", label: "Stories", blurb: "read a myth with its sources" },
  {
    path: "/journeys",
    label: "Journeys",
    blurb: "follow a guided path through one tradition",
  },
  {
    path: "/pantheons",
    label: "Pantheons",
    blurb: "see who is who in each tradition",
  },
] as const;

const CONFIRMATION_CAMPAIGN = "confirmation";

/** `&` is the only character in our own URLs that needs escaping in an attribute. */
export function confirmationEmail(confirmUrl: string): {
  html: string;
  text: string;
} {
  // confirmUrl is built by the server from a fixed origin and a base64url
  // token, so it carries no user-supplied markup. The UTM tag is appended
  // after the token, which stays first and unchanged.
  const confirmHref = tagEmailUrl(confirmUrl, CONFIRMATION_CAMPAIGN);
  const points = CONFIRMATION_STARTING_POINTS.map((point) => ({
    ...point,
    href: tagEmailUrl(`${siteConfig.url}${point.path}`, CONFIRMATION_CAMPAIGN),
  }));
  const expectation =
    "Once you confirm, you get one myth once a week, with its sources and a question to think about.";
  const leave = "Every issue has an unsubscribe link at the bottom.";
  const ignore =
    "If this was not you, ignore this email. You will not be subscribed and will not hear from us again.";
  const text = [
    "Someone, hopefully you, asked to receive the Mythos Atlas weekly myth at this address.",
    "",
    `Confirm the subscription: ${confirmHref}`,
    "",
    expectation,
    "",
    "While you wait for the first issue, here are three places to start:",
    ...points.map((p) => `- ${p.label}, ${p.blurb}: ${p.href}`),
    "",
    leave,
    "",
    ignore,
  ].join("\n");
  const html = emailLayout({
    title: "Confirm your weekly myth",
    previewText: expectation,
    runningHead: "The weekly myth",
    bodyHtml: [
      emailParagraph(
        "Someone, hopefully you, asked to receive the Mythos Atlas weekly myth at this address.",
      ),
      emailButton(confirmHref, "Confirm the subscription"),
      emailParagraph(expectation),
      emailParagraph(
        "While you wait for the first issue, here are three places to start:",
      ),
      ...points.map((p) =>
        emailParagraph(`${emailLink(p.href, p.label)}, ${escapeHtml(p.blurb)}`),
      ),
    ].join("\n"),
    footerHtml: [emailFootnote(leave), emailFootnote(ignore)].join("\n"),
  });
  return { html, text };
}

/**
 * Step one of double opt-in. Records the address as an unsubscribed contact
 * outside the digest segment (so no broadcast can reach it) and emails a
 * signed confirmation link. An existing contact is left exactly as it is, so a
 * stranger cannot unsubscribe or re-subscribe someone else, and the response
 * never reveals whether an address was known.
 */
export async function requestNewsletterConfirmation(
  client: NewsletterClient,
  opts: { email: string; from: string; confirmUrl: string },
): Promise<SubscribeResult> {
  const created = await client.contacts.create({
    email: opts.email,
    unsubscribed: true,
  });
  if (created.error && !isAlreadyExists(created.error)) {
    return { ok: false, reason: "upstream_error" };
  }

  const { html, text } = confirmationEmail(opts.confirmUrl);
  const sent = await client.emails.send({
    from: opts.from,
    to: opts.email,
    subject: CONFIRMATION_SUBJECT,
    html,
    text,
  });
  return sent.error ? { ok: false, reason: "upstream_error" } : { ok: true };
}

export type MutationGuardVerdict =
  "ok" | "lost" | "unsubscribed" | "unavailable";

/**
 * Called immediately before EVERY Resend mutation in the confirm sequence.
 * Anything but "ok" aborts the sequence before the call is made.
 */
export type MutationGuard = () => Promise<MutationGuardVerdict>;

/**
 * Called once after the last mutation. "unsubscribed" means the reader left
 * while the mutation was running, so the contact must be set unsubscribed again.
 * "undeliverable" means our mail bounced or drew a complaint meanwhile, so the
 * contact must leave our segment again.
 */
export type PostMutationCheck = () => Promise<
  "ok" | "unsubscribed" | "undeliverable" | "unavailable"
>;

export type ConfirmResult =
  | { ok: true }
  | {
      ok: false;
      reason: "upstream_error";
      /**
       * True when the reader's unsubscribe could not be re-applied, so Resend
       * may still hold the contact subscribed. The caller must persist that
       * repair; nothing else will retry it.
       */
      repairNeeded?: true;
    }
  | {
      ok: false;
      reason: "aborted";
      verdict: Exclude<MutationGuardVerdict, "ok">;
    };

const REASSERT_ATTEMPTS = 3;

/**
 * Set a contact unsubscribed, only if it is not already. Idempotent: the read
 * first means a repair that is already in place makes no write, and so emits
 * no contact.updated event for the webhook to answer with another repair. A
 * contact Resend does not know has nothing to repair. The write is retried a
 * few times because nobody else will retry it.
 *
 * `mayWrite` is checked immediately before every write, retries included. A
 * caller holding a lease passes it so a read that stalled past the lease never
 * becomes a stale unsubscribe over a newer confirmation; when it returns false
 * nothing is written and the result is `lost`.
 */
export async function reassertUnsubscribed(
  client: NewsletterClient,
  email: string,
  mayWrite?: () => Promise<boolean>,
): Promise<{ ok: boolean; lost?: true }> {
  for (let attempt = 0; attempt < REASSERT_ATTEMPTS; attempt += 1) {
    const current = await client.contacts.get({ email });
    if (current.error) {
      if (current.error.statusCode === 404) return { ok: true };
      continue;
    }
    if (current.data?.unsubscribed === true) return { ok: true };
    if (mayWrite && !(await mayWrite())) return { ok: false, lost: true };
    const updated = await client.contacts.update({ email, unsubscribed: true });
    if (!updated.error) return { ok: true };
  }
  return { ok: false };
}

/**
 * Take a contact out of the digest segment, which is all the weekly broadcast
 * sends to. The Resend account is shared with other apps, so a bounce or
 * complaint about our mail ends here and leaves the contact-wide `unsubscribed`
 * flag, which every app's broadcasts obey, alone. Reads first, retries and
 * honours `mayWrite` for the same reasons as reassertUnsubscribed.
 */
export async function removeFromDigestSegment(
  client: NewsletterClient,
  email: string,
  segmentId: string,
  mayWrite?: () => Promise<boolean>,
): Promise<{ ok: boolean; lost?: true }> {
  for (let attempt = 0; attempt < REASSERT_ATTEMPTS; attempt += 1) {
    const current = await client.contacts.segments.list({ email, limit: 100 });
    if (current.error) {
      if (current.error.statusCode === 404) return { ok: true };
      continue;
    }
    const page = current.data;
    if (
      page &&
      !page.has_more &&
      !page.data.some((segment) => segment.id === segmentId)
    ) {
      return { ok: true };
    }
    if (mayWrite && !(await mayWrite())) return { ok: false, lost: true };
    const removed = await client.contacts.segments.remove({ email, segmentId });
    if (!removed.error || removed.error.statusCode === 404) return { ok: true };
  }
  return { ok: false };
}

/**
 * Step two, run only after the signed link checks out: mark the contact
 * subscribed and put it in the digest segment, which is all the weekly
 * broadcast sends to.
 *
 * Resend has no conditional write, so a stale writer is handled from both
 * sides. `mayMutate` runs before create, update and segments.add alike and
 * aborts before the call is made. `afterMutation` runs once the last call has
 * returned (calls are awaited to completion, so nothing runs after this
 * function returns) and catches an unsubscribe that landed while a call was
 * already in flight, which no pre-check can: it sets the contact unsubscribed
 * again (or, for a bounce or complaint, takes it out of the segment again), so
 * consent ends on the reader's latest intent.
 */
export async function confirmNewsletterSubscription(
  client: NewsletterClient,
  email: string,
  segmentId: string,
  mayMutate: MutationGuard,
  afterMutation?: PostMutationCheck,
): Promise<ConfirmResult> {
  let mutated = false;
  const result = await runConfirm(client, email, segmentId, mayMutate, () => {
    mutated = true;
  });
  if (!mutated || !afterMutation) return result;

  const verdict = await afterMutation();
  if (verdict === "ok") return result;
  // "unavailable" cannot tell whether the reader left, so it fails closed too.
  let repaired = false;
  try {
    repaired = (
      verdict === "undeliverable"
        ? await removeFromDigestSegment(client, email, segmentId)
        : await reassertUnsubscribed(client, email)
    ).ok;
  } catch {
    // A throwing client is a failed repair, not a reason to lose the signal.
  }
  if (!repaired) {
    return { ok: false, reason: "upstream_error", repairNeeded: true };
  }
  return {
    ok: false,
    reason: "aborted",
    verdict: verdict === "undeliverable" ? "unsubscribed" : verdict,
  };
}

async function runConfirm(
  client: NewsletterClient,
  email: string,
  segmentId: string,
  mayMutate: MutationGuard,
  markMutated: () => void,
): Promise<ConfirmResult> {
  const abort = async (): Promise<ConfirmResult | null> => {
    const verdict = await mayMutate();
    return verdict === "ok" ? null : { ok: false, reason: "aborted", verdict };
  };

  const blockedCreate = await abort();
  if (blockedCreate) return blockedCreate;
  markMutated();
  const created = await client.contacts.create({
    email,
    unsubscribed: false,
    segments: [{ id: segmentId }],
  });
  if (!created.error) return { ok: true };
  if (!isAlreadyExists(created.error)) {
    return { ok: false, reason: "upstream_error" };
  }

  const blockedUpdate = await abort();
  if (blockedUpdate) return blockedUpdate;
  markMutated();
  const updated = await client.contacts.update({ email, unsubscribed: false });
  if (updated.error) return { ok: false, reason: "upstream_error" };

  const blockedAdd = await abort();
  if (blockedAdd) return blockedAdd;
  markMutated();
  const added = await client.contacts.segments.add({ email, segmentId });
  if (added.error && !isAlreadyExists(added.error)) {
    return { ok: false, reason: "upstream_error" };
  }
  return { ok: true };
}

const GMAIL_DOMAINS = new Set(["gmail.com", "googlemail.com"]);

/**
 * Canonical mailbox for RATE-LIMIT KEYS ONLY. Delivery always uses the
 * submitted address. Providers deliver `victim+1@x`, `victim+2@x` to the
 * same inbox, and Gmail also ignores dots in the local part, so a limiter
 * keyed on the literal address gives every alias its own allowance.
 * Lowercases, strips a `+tag` for every provider, and strips dots plus
 * folds googlemail.com into gmail.com for Gmail.
 */
export function canonicalMailboxKey(email: string): string {
  const lowered = email.trim().toLowerCase();
  const at = lowered.lastIndexOf("@");
  if (at < 1) return lowered;
  let local = lowered.slice(0, at);
  let domain = lowered.slice(at + 1);
  const plus = local.indexOf("+");
  if (plus > 0) local = local.slice(0, plus);
  if (GMAIL_DOMAINS.has(domain)) {
    local = local.replaceAll(".", "");
    domain = "gmail.com";
  }
  return `${local}@${domain}`;
}
