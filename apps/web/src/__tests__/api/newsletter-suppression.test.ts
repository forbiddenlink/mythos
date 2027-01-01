import type { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The Resend account is shared, so a bounce or complaint about Mythos mail
 * removes the contact from the Mythos segment only. A newer confirmation beats
 * an older event and a newer event beats an older confirmation, however late
 * either is delivered.
 */

const SEGMENT = "seg_mythos";

const fake = vi.hoisted(() => ({
  contacts: new Map<string, { unsubscribed: boolean; segments: Set<string> }>(),
  globalWrites: [] as boolean[],
  removeFails: false,
  /** Runs while the confirm's unsubscribed:false update is in flight. */
  duringUpdate: null as null | (() => Promise<void>),
  event: null as unknown,
}));

const store = await vi.hoisted(async () =>
  (await import("../helpers/fake-upstash")).createFakeRedis(),
);

vi.mock("resend", () => ({
  Resend: class {
    webhooks = { verify: () => fake.event };
    contacts = {
      async create(p: {
        email: string;
        unsubscribed?: boolean;
        segments?: Array<{ id: string }>;
      }) {
        if (fake.contacts.has(p.email)) {
          return { error: { message: "already exists", statusCode: 409 } };
        }
        fake.contacts.set(p.email, {
          unsubscribed: p.unsubscribed ?? false,
          segments: new Set(p.segments?.map((s) => s.id)),
        });
        return { error: null };
      },
      async update(p: { email: string; unsubscribed: boolean }) {
        fake.globalWrites.push(p.unsubscribed);
        const during = fake.duringUpdate;
        if (during && !p.unsubscribed) {
          fake.duringUpdate = null;
          await during();
        }
        const contact = fake.contacts.get(p.email);
        if (contact) contact.unsubscribed = p.unsubscribed;
        return { error: null };
      },
      async get({ email }: { email: string }) {
        const contact = fake.contacts.get(email);
        return contact
          ? { error: null, data: { unsubscribed: contact.unsubscribed } }
          : { error: { message: "not found", statusCode: 404 }, data: null };
      },
      segments: {
        async add(p: { email: string; segmentId: string }) {
          fake.contacts.get(p.email)?.segments.add(p.segmentId);
          return { error: null };
        },
        async remove(p: { email: string; segmentId: string }) {
          if (fake.removeFails) {
            return { error: { message: "boom", statusCode: 500 } };
          }
          const contact = fake.contacts.get(p.email);
          if (!contact) {
            return { error: { message: "not found", statusCode: 404 } };
          }
          contact.segments.delete(p.segmentId);
          return { error: null };
        },
      },
    };
    emails = { send: async () => ({ error: null }) };
  },
}));

vi.mock("@upstash/ratelimit", async () =>
  (await import("../helpers/fake-upstash")).fakeRatelimitModule(store),
);
vi.mock("@upstash/redis", async () =>
  (await import("../helpers/fake-upstash")).fakeRedisModule(store),
);

import { GET as REPAIR_CRON } from "@/app/api/cron/newsletter-consent-repair/route";
import { POST as CONFIRM } from "@/app/api/newsletter/confirm/route";
import { POST as WEBHOOK } from "@/app/api/newsletter/webhook/route";
import { runWeeklyDigest } from "@/lib/newsletter-broadcast";
import { recordNewsletterUnsubscribe } from "@/lib/newsletter-redemption";
import { createConfirmToken } from "@/lib/newsletter-token";

const ORIGINAL_ENV = { ...process.env };
const EMAIL = "reader@example.com";
const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 9, 20, 12, 0, 0);

const contact = () => fake.contacts.get(EMAIL)!;
const inSegment = () => contact().segments.has(SEGMENT);

function request(path: string, body: unknown = {}): NextRequest {
  return new Request(`http://localhost:3000${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      host: "localhost:3000",
      "x-real-ip": "10.0.0.1",
      "svix-id": "msg_1",
      "svix-timestamp": "1",
      "svix-signature": "v1,abc",
    },
    body: JSON.stringify(body),
  }) as unknown as NextRequest;
}

function deliver(event: unknown) {
  fake.event = event;
  return WEBHOOK(request("/api/newsletter/webhook"));
}

const complaint = (atMs: number) => ({
  type: "email.complained",
  created_at: new Date(atMs).toISOString(),
  data: { email_id: "e1", from: "digest@example.com", to: [EMAIL] },
});

const bounce = (atMs: number) => ({
  ...complaint(atMs),
  type: "email.bounced",
  data: { ...complaint(atMs).data, bounce: { type: "Permanent" } },
});

const leftOnResend = (atMs: number) => ({
  type: "contact.updated",
  created_at: new Date(atMs).toISOString(),
  data: { email: EMAIL, unsubscribed: true, segment_ids: [SEGMENT] },
});

async function confirmAt(atMs: number) {
  vi.setSystemTime(atMs);
  const token = createConfirmToken(EMAIL, "re_test", new Date(atMs));
  return CONFIRM(request("/api/newsletter/confirm", { token }));
}

const cron = () =>
  REPAIR_CRON(
    new Request("http://localhost:3000/api/cron/newsletter-consent-repair", {
      headers: { authorization: "Bearer cron_test" },
    }),
  );

/** What Redis does to the seven-day confirm records once their TTL passes. */
function sevenDayRecordsExpire() {
  for (const key of store.hashes.keys()) {
    if (key.startsWith("mythos:newsletter:confirms:")) {
      store.hashes.delete(key);
    }
  }
}

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
  process.env.RESEND_API_KEY = "re_test";
  process.env.NEWSLETTER_FROM = "Mythos <digest@example.com>";
  process.env.RESEND_WEBHOOK_SECRET = "whsec_test";
  process.env.RESEND_SEGMENT_ID = SEGMENT;
  process.env.CRON_SECRET = "cron_test";
  process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
  process.env.UPSTASH_REDIS_REST_TOKEN = "token";
  fake.contacts.clear();
  fake.contacts.set(EMAIL, {
    unsubscribed: false,
    segments: new Set([SEGMENT]),
  });
  fake.globalWrites.length = 0;
  fake.removeFails = false;
  fake.duringUpdate = null;
  fake.event = null;
  store.reset();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T0);
});

afterEach(() => {
  vi.useRealTimers();
  process.env = { ...ORIGINAL_ENV };
});

describe("a complaint or bounce stays inside the Mythos segment", () => {
  it.each([
    ["complaint", complaint],
    ["bounce", bounce],
  ])("removes on a %s without the account-wide flag", async (_, event) => {
    expect((await deliver(event(T0))).status).toBe(200);
    expect(inSegment()).toBe(false);
    expect(contact().unsubscribed).toBe(false);
    expect(fake.globalWrites).toEqual([]);
  });

  it("retries a failed removal from cron, still inside the segment only", async () => {
    fake.removeFails = true;
    expect((await deliver(complaint(T0))).status).toBe(500);
    fake.removeFails = false;
    expect(await (await cron()).json()).toMatchObject({ repaired: 1 });
    expect(inSegment()).toBe(false);
    expect(fake.globalWrites).toEqual([]);
  });

  it("removes a complaint that lands during a confirm", async () => {
    // The lock queues a real webhook behind the confirm, so record directly.
    fake.duringUpdate = async () => {
      await recordNewsletterUnsubscribe(EMAIL, T0 + 1000, "segment");
    };
    fake.contacts.set(EMAIL, { unsubscribed: true, segments: new Set() });
    expect((await confirmAt(T0)).status).toBe(409);
    expect(inSegment()).toBe(false);
    expect(fake.globalWrites).toEqual([false]);
  });

  it("also removes a reader who unsubscribed on Resend's page", async () => {
    contact().unsubscribed = true;
    expect((await deliver(leftOnResend(T0))).status).toBe(200);
    // So another product clearing the shared flag cannot bring Mythos back.
    expect(inSegment()).toBe(false);
    expect(contact().unsubscribed).toBe(true);
  });
});

describe("the reader's newest choice wins", () => {
  it("keeps a newer confirmation over an old bounce repair after seven days", async () => {
    fake.removeFails = true;
    await deliver(bounce(T0));
    fake.removeFails = false;
    expect((await confirmAt(T0 + DAY)).status).toBe(200);
    vi.setSystemTime(T0 + 9 * DAY);
    sevenDayRecordsExpire();
    expect(await (await cron()).json()).toMatchObject({ superseded: 1 });
    expect(inSegment()).toBe(true);
    expect(contact().unsubscribed).toBe(false);
  });

  it.each([
    ["complaint", complaint],
    ["bounce", bounce],
    ["contact.updated", leftOnResend],
  ])(
    "ignores a %s replayed after seven days and a newer confirm",
    async (_, event) => {
      await deliver(event(T0));
      expect((await confirmAt(T0 + DAY)).status).toBe(200);
      vi.setSystemTime(T0 + 9 * DAY);
      sevenDayRecordsExpire();
      expect((await deliver(event(T0))).status).toBe(200);
      expect(inSegment()).toBe(true);
      expect(contact().unsubscribed).toBe(false);
    },
  );

  it("lets a newer complaint beat an older confirmation, even after seven days", async () => {
    expect((await confirmAt(T0)).status).toBe(200);
    fake.removeFails = true;
    await deliver(complaint(T0 + DAY));
    fake.removeFails = false;
    vi.setSystemTime(T0 + 9 * DAY);
    sevenDayRecordsExpire();
    expect(await (await cron()).json()).toMatchObject({ repaired: 1 });
    expect(inSegment()).toBe(false);
  });

  it("refuses a link issued before a complaint", async () => {
    await deliver(complaint(T0 + 1000));
    expect((await confirmAt(T0)).status).toBe(409);
    expect(inSegment()).toBe(false);
  });
});

describe("the digest waits for owed removals", () => {
  const send = vi.fn(async () => ({ data: { id: "b1" }, error: null }));
  const digest = () =>
    runWeeklyDigest({
      client: {
        broadcasts: {
          list: async () => ({
            data: { data: [], has_more: false },
            error: null,
          }),
          create: async () => ({ data: { id: "b1" }, error: null }),
          get: async () => ({ data: { id: "b1" }, error: null }),
          send,
        },
      },
      lock: { acquire: async () => "owner", release: async () => {} },
      stories: [
        {
          slug: "s",
          title: "A story",
          summary: "Summary.",
          keyExcerpts: "Excerpt.",
          moralThemes: ["justice"],
          pantheonId: "greek-pantheon",
          citationSources: [{ title: "Theogony", author: "Hesiod" }],
        },
      ],
      journeys: [],
      now: new Date(),
      segmentId: SEGMENT,
      from: "digest@example.com",
      send: true,
      postalAddress: "1 Test Street",
    });

  beforeEach(() => send.mockClear());

  it("blocks the send while a removal is outstanding, then sends", async () => {
    fake.removeFails = true;
    await deliver(complaint(T0));
    expect(await digest()).toMatchObject({
      status: "blocked",
      reason: "pending_unsubscribes",
    });
    expect(send).not.toHaveBeenCalled();
    fake.removeFails = false;
    await cron();
    expect(await digest()).toMatchObject({ status: "sent" });
  });
});
