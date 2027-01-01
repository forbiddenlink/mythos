import type { NextRequest } from "next/server";
import { Resend } from "resend";
import { readCappedStream } from "@/lib/http/read-json-body";
import { logger } from "@/lib/logger";
import {
  getNewsletterConfig,
  getNewsletterWebhookSecret,
  suppressContact,
} from "@/lib/newsletter";
import {
  assessConsentRepair,
  recordConsentRepair,
  type ConsentLockHandle,
  recordNewsletterUnsubscribe,
  unsubscribeNeedsRepair,
  withConsentLock,
} from "@/lib/newsletter-redemption";
import { noStoreJson as json } from "@/lib/http/no-store-json";

/** Resend contact events are a few hundred bytes; anything this big is not one. */
const MAX_BODY_BYTES = 64 * 1024;

/**
 * Resend webhook receiver. Readers unsubscribe on Resend's hosted page, so
 * this is the only way the app learns of it. A contact.updated event that
 * leaves the contact unsubscribed is recorded, and the confirm route then
 * refuses any link issued before that moment (see newsletter-redemption).
 * The contact is also removed from the digest segment. A confirm that was
 * running around the unsubscribe may have committed over it, and only then is
 * the account-wide unsubscribed flag set again.
 *
 * email.bounced (permanent only) and email.complained record the leave and
 * remove the contact from the digest segment. The Resend account is shared, so
 * only mail sent from NEWSLETTER_FROM counts and the account-wide flag is never
 * touched.
 *
 * contact.created is ignored on purpose: step one creates the contact as
 * unsubscribed, which is not a reader leaving. Requests are authenticated by
 * Resend's signature (RESEND_WEBHOOK_SECRET), not by origin.
 */
export async function POST(req: NextRequest) {
  const config = getNewsletterConfig();
  const secret = getNewsletterWebhookSecret();
  if (!secret) {
    logger.error("Resend webhook secret is not set", {});
    return json({ ok: false, reason: "not_configured" }, 500);
  }
  if (!config) {
    return json({ ok: false, reason: "not_configured" }, 501);
  }

  // Cap the read before the signature check: verification needs the whole
  // body, so an uncapped read lets any caller make us buffer it first.
  const declaredLength = Number(req.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    await req.body?.cancel();
    return json({ ok: false, reason: "too_large" }, 413);
  }
  const bytes = await readCappedStream(req.body, MAX_BODY_BYTES);
  if (bytes === null) return json({ ok: false, reason: "too_large" }, 413);
  const payload = new TextDecoder().decode(bytes);
  const resend = new Resend(config.apiKey);
  let event: ReturnType<Resend["webhooks"]["verify"]>;
  try {
    event = resend.webhooks.verify({
      payload,
      headers: {
        id: req.headers.get("svix-id") ?? "",
        timestamp: req.headers.get("svix-timestamp") ?? "",
        signature: req.headers.get("svix-signature") ?? "",
      },
      webhookSecret: secret,
    });
  } catch {
    return json({ ok: false, reason: "invalid_signature" }, 401);
  }

  if (event.type === "email.bounced" || event.type === "email.complained") {
    return handleUndeliverable(resend, config, event);
  }

  if (event.type !== "contact.updated" || event.data.unsubscribed !== true) {
    return json({ ok: true, recorded: false }, 200);
  }

  const email = event.data.email;
  const parsedAt = Date.parse(event.created_at);
  const atMs = Number.isFinite(parsedAt) ? parsedAt : Date.now();

  // Record first and outside the lock: the record is monotonic and atomic, and
  // it must land even when the lock is busy, or the unsubscribe is lost once
  // Resend stops retrying. Only a failed write is a 503.
  const recorded = await recordNewsletterUnsubscribe(email, atMs);
  if (!recorded) {
    logger.error("Newsletter unsubscribe could not be recorded", {});
    // Non-2xx so Resend retries the delivery.
    return json({ ok: false, reason: "unavailable" }, 503);
  }

  // Looking for an overlapping confirm and re-applying run under the
  // address's consent lock, so no confirm or cron repair slips between them.
  // Only a contact still in the digest segment needs removing, which also
  // keeps our own removals from echoing. Unknown membership means remove.
  const listed = event.data.segment_ids?.includes(config.segmentId) ?? true;
  const locked = await withConsentLock(email, (lock) =>
    applyUnsubscribe(
      resend,
      email,
      atMs,
      { segmentId: config.segmentId, listed },
      lock,
    ),
  );
  if (!locked.locked) {
    logger.error("Newsletter consent lock unavailable for unsubscribe", {});
    return deferRepair(email, atMs, 200);
  }
  return locked.value;
}

type UndeliverableEvent = Extract<
  ReturnType<Resend["webhooks"]["verify"]>,
  { type: "email.bounced" | "email.complained" }
>;

/** The bare, lowercased address of `a@b.c` or `Name <a@b.c>`. */
function mailboxOf(value: string): string {
  return (/<([^<>]*)>\s*$/.exec(value)?.[1] ?? value).trim().toLowerCase();
}

/** A bounce or complaint about mail this app sent. */
async function handleUndeliverable(
  resend: Resend,
  { from, segmentId }: { from: string; segmentId: string },
  event: UndeliverableEvent,
): Promise<Response> {
  const ignored = () => json({ ok: true, recorded: false }, 200);
  if (mailboxOf(String(event.data.from)) !== mailboxOf(from)) return ignored();
  if (event.type === "email.bounced") {
    const type = event.data.bounce?.type;
    if (type && type.toLowerCase() !== "permanent") return ignored();
  }

  const parsedAt = Date.parse(event.created_at);
  const atMs = Number.isFinite(parsedAt) ? parsedAt : Date.now();
  let failed = false;
  for (const to of event.data.to) {
    const email = mailboxOf(to);
    // As for an unsubscribe: record first and outside the lock.
    if (!(await recordNewsletterUnsubscribe(email, atMs, "segment"))) {
      failed = true;
      continue;
    }
    const locked = await withConsentLock(email, (lock) =>
      unsubscribeUndeliverable(resend, segmentId, email, atMs, lock),
    );
    // A busy lock is fine once the cron has the work.
    const done = locked.locked
      ? locked.value
      : await recordConsentRepair(email, atMs);
    if (!done) failed = true;
  }
  if (failed) {
    logger.error("Resend event could not be applied", {
      type: event.type,
      emailId: event.data.email_id,
    });
    return json({ ok: false, reason: "unavailable" }, 500);
  }
  return json({ ok: true, recorded: true }, 200);
}

/**
 * Under the consent lock. False means Resend should redeliver; the work is
 * also queued for the cron where the store allows.
 */
async function unsubscribeUndeliverable(
  resend: Resend,
  segmentId: string,
  email: string,
  atMs: number,
  lock: ConsentLockHandle,
): Promise<boolean> {
  const verdict = await assessConsentRepair({
    email,
    atMs,
    kind: "unsubscribe",
    field: "",
  });
  // A confirm link issued since the event is a newer intent to subscribe.
  if (verdict === "superseded") return true;
  let applied = false;
  if (verdict === "owed") {
    try {
      applied = (
        await suppressContact(resend, email, { segmentId, global: false }, () =>
          lock.held(),
        )
      ).ok;
    } catch {
      // Queued below. Client errors may carry the address, so none is logged.
    }
  }
  if (!applied) await recordConsentRepair(email, atMs);
  return applied;
}

/**
 * Queue the re-apply for the cron (monotonic, so a newer intent is never
 * replaced). 200 when the work is durably queued, 503 when even that failed.
 */
async function deferRepair(
  email: string,
  atMs: number,
  queuedStatus: 200 | 503,
): Promise<Response> {
  if (!(await recordConsentRepair(email, atMs))) {
    logger.error("Newsletter consent repair could not be persisted", {});
    return json({ ok: false, reason: "unavailable" }, 503);
  }
  return queuedStatus === 200
    ? json({ ok: true, recorded: true, queued: true }, 200)
    : json({ ok: false, reason: "unavailable" }, 503);
}

async function applyUnsubscribe(
  resend: Resend,
  email: string,
  atMs: number,
  segment: { segmentId: string; listed: boolean },
  lock: ConsentLockHandle,
): Promise<Response> {
  // Record first, then look for a confirm: the confirm side does the reverse
  // (lists itself, then checks for an unsubscribe), so one of us always sees
  // the other. Both outcomes below are safe to repeat.
  const overlapped = await unsubscribeNeedsRepair(email, atMs);
  // Also judged against confirmations, so a late replay changes nothing.
  const verdict = await assessConsentRepair({
    email,
    atMs,
    kind: "unsubscribe",
    field: "",
  });
  if (overlapped === null || verdict === null) {
    logger.error("Newsletter confirm activity could not be read", {});
    return json({ ok: false, reason: "unavailable" }, 503);
  }
  if (verdict === "owed" && (segment.listed || overlapped)) {
    // A lapsed lease must not be followed by a write; queue it and let Resend retry.
    if (!(await lock.held())) return deferRepair(email, atMs, 503);
    let repaired = false;
    try {
      repaired = (
        await suppressContact(resend, email, {
          segmentId: segment.segmentId,
          global: overlapped,
        })
      ).ok;
    } catch (error) {
      logger.error("Newsletter unsubscribe repair threw", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
    if (!repaired) {
      logger.error("Newsletter unsubscribe could not be re-applied", {});
      // Persist it too: Resend gives up retrying after a while, the cron does not.
      if (!(await recordConsentRepair(email, atMs))) {
        logger.error("Newsletter consent repair could not be persisted", {});
      }
      return json({ ok: false, reason: "unavailable" }, 503);
    }
  }
  return json({ ok: true, recorded: true }, 200);
}
