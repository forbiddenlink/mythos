import { createHmac, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Hard bounces and spam complaints on the signed Resend webhook. Payloads are
 * signed with a generated secret so the SDK's real verification runs; only the
 * contacts API is faked.
 */

const fake = vi.hoisted(() => ({
  contacts: new Map<string, { unsubscribed: boolean; inSegment: boolean }>(),
  updates: [] as Array<{ email: string; unsubscribed?: boolean }>,
  removeFails: false,
  removals: [] as string[],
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
            segments: {
              async remove({ email }: { email: string }) {
                if (fake.removeFails) {
                  return { error: { message: "boom", statusCode: 500 } };
                }
                const contact = fake.contacts.get(email);
                if (!contact) {
                  return { error: { message: "not found", statusCode: 404 } };
                }
                fake.removals.push(email);
                contact.inSegment = false;
                return { error: null };
              },
            },
          },
        });
      }
    },
  };
});

import { POST } from "@/app/api/newsletter/webhook/route";
import {
  __resetNewsletterRedemptionForTests,
  checkConfirmMutationAllowed,
  claimConfirmToken,
  completeConfirmToken,
  listConsentRepairs,
} from "@/lib/newsletter-redemption";
import { createConfirmToken } from "@/lib/newsletter-token";

const ORIGINAL_ENV = { ...process.env };
const SECRET_KEY = randomBytes(24);
const SECRET = `whsec_${SECRET_KEY.toString("base64")}`;
const READER = "reader@example.org";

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

const subscribed = () => fake.contacts.get(READER)?.inSegment === true;

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
  process.env.RESEND_API_KEY = "re_test";
  process.env.NEWSLETTER_FROM = "Mythos Atlas <digest@example.com>";
  process.env.RESEND_WEBHOOK_SECRET = SECRET;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  __resetNewsletterRedemptionForTests();
  fake.contacts.clear();
  fake.contacts.set(READER, { unsubscribed: false, inSegment: true });
  fake.updates.length = 0;
  fake.removeFails = false;
  fake.removals.length = 0;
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
    expect(fake.updates).toEqual([]);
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
    "removes the contact from the digest on a bounce of type %s",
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
      expect(fake.removals).toEqual([READER]);
      expect(fake.updates).toEqual([]);
    },
  );

  it("removes every recipient of a complaint", async () => {
    fake.contacts.set("second@example.org", {
      unsubscribed: false,
      inSegment: true,
    });
    const res = await POST(
      signed(
        emailEvent("email.complained", { to: [READER, "second@example.org"] }),
      ),
    );
    expect(res.status).toBe(200);
    expect([...fake.contacts.values()].some((c) => c.inSegment)).toBe(false);
    expect(fake.updates).toEqual([]);
  });

  it("answers 200 for an address with no contact", async () => {
    const res = await POST(
      signed(emailEvent("email.complained", { to: ["stranger@example.org"] })),
    );
    expect(res.status).toBe(200);
    expect(fake.updates).toEqual([]);
  });

  it("answers 500 when the contact cannot be removed, and queues it", async () => {
    fake.removeFails = true;
    const res = await POST(signed(emailEvent("email.complained")));
    expect(res.status).toBe(500);
    expect(await listConsentRepairs()).toMatchObject([
      { email: READER, kind: "unsubscribe" },
    ]);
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

  it("is harmless when delivered twice, and the echoed contact.updated writes nothing", async () => {
    const event = emailEvent("email.complained");
    expect((await POST(signed(event))).status).toBe(200);
    expect((await POST(signed(event))).status).toBe(200);
    // An update Resend might send back for the removed contact.
    const echo = await POST(
      signed({
        type: "contact.updated",
        created_at: new Date().toISOString(),
        data: { email: READER, unsubscribed: false, segment_ids: [] },
      }),
    );
    expect(echo.status).toBe(200);
    expect(fake.updates).toEqual([]);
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
    // The broadcast goes to segment members that are not unsubscribed.
    const recipients = () =>
      [...fake.contacts]
        .filter(([, c]) => c.inSegment && !c.unsubscribed)
        .map(([e]) => e);
    expect(recipients()).toEqual([READER]);

    await POST(
      signed(emailEvent("email.bounced", { bounceType: "Permanent" })),
    );

    expect(recipients()).toEqual([]);
    expect(await checkConfirmMutationAllowed(token, claim.marker, READER)).toBe(
      "unsubscribed",
    );
  });
});
