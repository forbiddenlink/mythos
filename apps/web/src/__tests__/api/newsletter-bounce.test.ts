import { createHmac, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Hard bounces and spam complaints on the signed Resend webhook. Payloads are
 * signed with a generated secret so the SDK's real verification runs; only the
 * contacts API is faked.
 */

const fake = vi.hoisted(() => ({
  contacts: new Map<string, { unsubscribed: boolean; segments: string[] }>(),
  updates: [] as Array<{ email: string; unsubscribed?: boolean }>,
  removals: [] as Array<{ email: string; segmentId: string }>,
  removeFails: false,
}));

vi.mock("resend", async (importOriginal) => {
  const actual = await importOriginal<typeof import("resend")>();
  return {
    Resend: class extends actual.Resend {
      constructor(key?: string) {
        super(key);
        Object.assign(this, {
          contacts: {
            async get({ email }: { email: string }) {
              const contact = fake.contacts.get(email);
              return contact
                ? { error: null, data: { ...contact } }
                : {
                    error: { message: "not found", statusCode: 404 },
                    data: null,
                  };
            },
            async update(payload: { email: string; unsubscribed?: boolean }) {
              fake.updates.push(payload);
              const contact = fake.contacts.get(payload.email);
              if (contact && payload.unsubscribed !== undefined) {
                contact.unsubscribed = payload.unsubscribed;
              }
              return { error: null };
            },
            async create() {
              return { error: { message: "already exists", statusCode: 409 } };
            },
            segments: {
              async list({ email }: { email: string }) {
                const contact = fake.contacts.get(email);
                return contact
                  ? {
                      error: null,
                      data: {
                        data: contact.segments.map((id) => ({ id })),
                        has_more: false,
                      },
                    }
                  : {
                      error: { message: "not found", statusCode: 404 },
                      data: null,
                    };
              },
              async add(options: { email: string; segmentId: string }) {
                fake.contacts
                  .get(options.email)
                  ?.segments.push(options.segmentId);
                return { error: null };
              },
              async remove(options: { email: string; segmentId: string }) {
                if (fake.removeFails) {
                  return { error: { message: "boom", statusCode: 500 } };
                }
                fake.removals.push(options);
                const contact = fake.contacts.get(options.email);
                if (contact) {
                  contact.segments = contact.segments.filter(
                    (id) => id !== options.segmentId,
                  );
                }
                return { error: null };
              },
            },
          },
        });
      }
    },
  };
});

import { Resend } from "resend";
import { POST } from "@/app/api/newsletter/webhook/route";
import { confirmNewsletterSubscription } from "@/lib/newsletter";
import { runConsentRepairs } from "@/lib/newsletter-consent-repair";
import {
  __resetNewsletterRedemptionForTests,
  armConfirmReconcile,
  checkConfirmMutationAllowed,
  checkUnsubscribeAfterMutation,
  claimConfirmToken,
  completeConfirmToken,
  listConsentRepairs,
  recordNewsletterUnsubscribe,
} from "@/lib/newsletter-redemption";
import { createConfirmToken } from "@/lib/newsletter-token";

const ORIGINAL_ENV = { ...process.env };
const SECRET_KEY = randomBytes(24);
const SECRET = `whsec_${SECRET_KEY.toString("base64")}`;
const READER = "reader@example.org";
const SEGMENT = "seg_mythos";
const OTHER_APP_SEGMENT = "seg_other_app";

function signed(body: unknown, key: Buffer = SECRET_KEY): NextRequest {
  const payload = JSON.stringify(body);
  const id = `msg_${randomBytes(6).toString("hex")}`;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", key)
    .update(`${id}.${timestamp}.${payload}`)
    .digest("base64");
  return new Request("http://localhost:3000/api/newsletter/webhook", {
    method: "POST",
    headers: {
      "svix-id": id,
      "svix-timestamp": timestamp,
      "svix-signature": `v1,${signature}`,
    },
    body: payload,
  }) as unknown as NextRequest;
}

function emailEvent(
  type: "email.bounced" | "email.complained" | "email.delivered",
  options: {
    from?: string;
    to?: string[];
    bounceType?: string;
    createdAt?: string;
  } = {},
) {
  return {
    type,
    created_at: options.createdAt ?? new Date().toISOString(),
    data: {
      email_id: "email_1",
      broadcast_id: "broadcast_1",
      from: options.from ?? "Mythos Atlas <Digest@Example.com>",
      to: options.to ?? [READER],
      subject: "The weekly myth",
      ...(type === "email.bounced"
        ? {
            bounce: {
              type: options.bounceType,
              subType: "General",
              message: "rejected",
            },
          }
        : {}),
    },
  };
}

const contact = () => ({
  unsubscribed: false,
  segments: [OTHER_APP_SEGMENT, SEGMENT],
});
/** Who Resend would send a broadcast for this segment to. */
const recipients = (segmentId: string) =>
  [...fake.contacts]
    .filter(([, c]) => !c.unsubscribed && c.segments.includes(segmentId))
    .map(([email]) => email);
const subscribed = () => recipients(SEGMENT).includes(READER);

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
  process.env.RESEND_API_KEY = "re_test";
  process.env.NEWSLETTER_FROM = "Mythos Atlas <digest@example.com>";
  process.env.RESEND_WEBHOOK_SECRET = SECRET;
  process.env.RESEND_SEGMENT_ID = SEGMENT;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  __resetNewsletterRedemptionForTests();
  fake.contacts.clear();
  fake.contacts.set(READER, contact());
  fake.updates.length = 0;
  fake.removals.length = 0;
  fake.removeFails = false;
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("resend webhook: bounces and complaints", () => {
  it("rejects a signature made with another secret", async () => {
    const res = await POST(
      signed(emailEvent("email.complained"), randomBytes(24)),
    );
    expect(res.status).toBe(401);
    expect(subscribed()).toBe(true);
  });

  it("answers 500 while the signing secret is missing", async () => {
    delete process.env.RESEND_WEBHOOK_SECRET;
    expect((await POST(signed(emailEvent("email.complained")))).status).toBe(
      500,
    );
    expect(subscribed()).toBe(true);
  });

  it.each([
    "Other App <other@example.com>",
    "digest@example.net",
    "Mythos Atlas <digest@example.com.evil.test>",
    "digest@example.com <other@example.com>",
  ])("ignores mail sent from %s", async (from) => {
    const res = await POST(signed(emailEvent("email.complained", { from })));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ recorded: false });
    expect(subscribed()).toBe(true);
    expect(fake.removals).toEqual([]);
  });

  it.each(["Transient", "Temporary", "Undetermined"])(
    "ignores a %s bounce",
    async (bounceType) => {
      const res = await POST(
        signed(emailEvent("email.bounced", { bounceType })),
      );
      expect(res.status).toBe(200);
      expect(subscribed()).toBe(true);
    },
  );

  it("ignores other email events", async () => {
    const res = await POST(signed(emailEvent("email.delivered")));
    expect(res.status).toBe(200);
    expect(subscribed()).toBe(true);
  });

  it.each(["Permanent", undefined])(
    "takes the contact out of our segment on a bounce of type %s",
    async (bounceType) => {
      const res = await POST(
        signed(
          emailEvent("email.bounced", {
            bounceType,
            to: ["Reader@Example.org"],
          }),
        ),
      );
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true, recorded: true });
      expect(fake.removals).toEqual([{ email: READER, segmentId: SEGMENT }]);
    },
  );

  it("removes every recipient of a complaint", async () => {
    fake.contacts.set("second@example.org", contact());
    const res = await POST(
      signed(
        emailEvent("email.complained", { to: [READER, "second@example.org"] }),
      ),
    );
    expect(res.status).toBe(200);
    expect(recipients(SEGMENT)).toEqual([]);
  });

  it.each(["email.complained", "email.bounced"] as const)(
    "leaves other apps on the shared Resend account alone after %s",
    async (type) => {
      await POST(signed(emailEvent(type, { bounceType: "Permanent" })));
      expect(recipients(SEGMENT)).toEqual([]);
      expect(recipients(OTHER_APP_SEGMENT)).toEqual([READER]);
      expect(fake.updates).toEqual([]);
    },
  );

  it("answers 200 for an address with no contact", async () => {
    const res = await POST(
      signed(emailEvent("email.complained", { to: ["stranger@example.org"] })),
    );
    expect(res.status).toBe(200);
    expect(fake.removals).toEqual([]);
  });

  it("answers 500 when the contact cannot be removed, and the cron repeats only that", async () => {
    fake.removeFails = true;
    const res = await POST(signed(emailEvent("email.complained")));
    expect(res.status).toBe(500);
    expect(await listConsentRepairs()).toMatchObject([
      { email: READER, kind: "segment" },
    ]);

    fake.removeFails = false;
    expect(
      await runConsentRepairs(new Resend("re_test"), SEGMENT),
    ).toMatchObject({ repaired: 1, failed: 0 });
    expect(recipients(SEGMENT)).toEqual([]);
    expect(recipients(OTHER_APP_SEGMENT)).toEqual([READER]);
    expect(await listConsentRepairs()).toEqual([]);
  });

  it("answers 500 when the unsubscribe record cannot be written", async () => {
    // Production with no shared store: nothing can be recorded.
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    try {
      const res = await POST(signed(emailEvent("email.complained")));
      expect(res.status).toBe(500);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("is harmless when delivered twice", async () => {
    const event = emailEvent("email.complained");
    expect((await POST(signed(event))).status).toBe(200);
    expect((await POST(signed(event))).status).toBe(200);
    expect(fake.removals).toHaveLength(1);
    expect(subscribed()).toBe(false);
  });

  it("does not undo a newer deliberate re-subscribe on a late redelivery", async () => {
    const createdAt = new Date(Date.now() - 60_000).toISOString();
    const token = createConfirmToken(READER, "re_test");
    const claim = await claimConfirmToken(token, 3600, READER);
    if (claim.status !== "claimed") throw new Error("claim failed");
    await completeConfirmToken(token, claim.marker, 3600, READER);

    const res = await POST(
      signed(emailEvent("email.complained", { createdAt })),
    );
    expect(res.status).toBe(200);
    expect(subscribed()).toBe(true);
  });

  it("leaves the weekly broadcast and pending confirm links skipping the person", async () => {
    const token = createConfirmToken(READER, "re_test");
    const claim = await claimConfirmToken(token, 3600, READER);
    if (claim.status !== "claimed") throw new Error("claim failed");
    expect(recipients(SEGMENT)).toEqual([READER]);

    await POST(
      signed(emailEvent("email.bounced", { bounceType: "Permanent" })),
    );

    expect(recipients(SEGMENT)).toEqual([]);
    expect(await checkConfirmMutationAllowed(token, claim.marker, READER)).toBe(
      "unsubscribed",
    );
  });
});

describe("a confirm that commits over a stop", () => {
  const issuedAt = () => Date.now() - 60_000;

  /** Runs a confirm whose post-check finds what `stop` recorded meanwhile. */
  async function confirmWhile(stop: () => Promise<unknown>) {
    const token = createConfirmToken(READER, "re_test", new Date(issuedAt()));
    const claim = await claimConfirmToken(token, 3600, READER);
    if (claim.status !== "claimed") throw new Error("claim failed");
    await armConfirmReconcile(READER, token);
    return confirmNewsletterSubscription(
      new Resend("re_test"),
      READER,
      SEGMENT,
      async () => "ok",
      async () => {
        await stop();
        return checkUnsubscribeAfterMutation(token, READER);
      },
    );
  }

  it("only leaves our segment again after a complaint", async () => {
    const result = await confirmWhile(() =>
      recordNewsletterUnsubscribe(READER, Date.now(), "segment"),
    );
    expect(result).toMatchObject({ ok: false, verdict: "unsubscribed" });
    expect(recipients(SEGMENT)).toEqual([]);
    expect(recipients(OTHER_APP_SEGMENT)).toEqual([READER]);
  });

  it("unsubscribes the whole contact when the reader left, even if a complaint follows", async () => {
    await confirmWhile(async () => {
      await recordNewsletterUnsubscribe(READER, Date.now() - 1_000);
      await recordNewsletterUnsubscribe(READER, Date.now(), "segment");
    });
    expect(recipients(OTHER_APP_SEGMENT)).toEqual([]);
  });

  it.each([
    ["segment", [READER]],
    ["account", []],
  ] as const)(
    "is finished by the cron with the %s scope",
    async (scope, otherAppRecipients) => {
      const result = await confirmWhile(async () => {
        await recordNewsletterUnsubscribe(READER, Date.now(), scope);
        throw new Error("the request died here");
      }).catch(() => "died");
      expect(result).toBe("died");
      expect(subscribed()).toBe(true);

      await runConsentRepairs(new Resend("re_test"), SEGMENT);
      expect(recipients(SEGMENT)).toEqual([]);
      expect(recipients(OTHER_APP_SEGMENT)).toEqual(otherAppRecipients);
    },
  );
});
