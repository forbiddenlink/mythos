import { describe, expect, it, vi } from "vitest";
import {
  handleWeeklyDigestRequest,
  runWeeklyDigest,
  type BroadcastClient,
  type DigestEnv,
  type DigestLock,
} from "@/lib/newsletter-broadcast";
import { DEFAULT_RESEND_SEGMENT_ID } from "@/lib/newsletter";
import { logger } from "@/lib/logger";
import { buildWeeklyDigest, type DigestStory } from "@/lib/newsletter-digest";

const NOW = new Date("2026-10-12T13:00:00Z"); // 2026-W42
const NAME = "Weekly myth 2026-W42";

const STORIES: DigestStory[] = [
  {
    slug: "titanomachy",
    title: "The Titanomachy",
    summary: "A ten-year war.",
    keyExcerpts: "The Olympians fought the Titans.",
    moralThemes: ["justice"],
    pantheonId: "greek-pantheon",
    citationSources: [{ title: "Theogony", author: "Hesiod" }],
  },
];

const ADDRESS = "PO Box 1, Springfield, ST 00000";

const ENV: DigestEnv = {
  CRON_SECRET: "s3cret",
  RESEND_API_KEY: "re_test",
  NEWSLETTER_FROM: "Mythos Atlas <digest@example.com>",
  NEWSLETTER_POSTAL_ADDRESS: ADDRESS,
};

/** The bodies a draft saved by an earlier run would hold, for a given address. */
function savedBodies(postalAddress: string | null) {
  const digest = buildWeeklyDigest(STORIES, [], NOW, { postalAddress });
  if (!digest) throw new Error("fixture story must be eligible");
  return { html: digest.html, text: digest.text };
}

function fakeClient(
  existing: Array<{ id: string; name: string; status: string }> = [],
  saved: { html: string; text: string } = savedBodies(ADDRESS),
) {
  const client = {
    broadcasts: {
      list: vi.fn(async () => ({
        data: { data: existing, has_more: false },
        error: null,
      })),
      create: vi.fn(async (_payload: Record<string, unknown>) => ({
        data: { id: "bc_new" },
        error: null,
      })),
      get: vi.fn(async (id: string) => ({
        data: { id, ...saved },
        error: null,
      })),
      send: vi.fn(async (id: string) => ({ data: { id }, error: null })),
    },
  } satisfies BroadcastClient;
  return client;
}

function fakeLock(): DigestLock {
  let held = false;
  return {
    acquire: async () => {
      if (held) return null;
      held = true;
      return "lease";
    },
    release: async () => {
      held = false;
    },
  };
}

function req(authorization?: string): Request {
  return new Request("http://localhost/api/cron/weekly-digest", {
    headers: authorization ? { authorization } : {},
  });
}

function handle(
  request: Request,
  client: BroadcastClient,
  env: DigestEnv = ENV,
) {
  const createClient = vi.fn(() => client);
  return {
    createClient,
    response: handleWeeklyDigestRequest(request, {
      env,
      stories: STORIES,
      journeys: [],
      now: NOW,
      createClient,
      createLock: () => fakeLock(),
    }),
  };
}

describe("weekly digest cron auth and config", () => {
  it("returns a sanitized failure and reports a thrown provider error", async () => {
    const client = fakeClient();
    client.broadcasts.list.mockRejectedValueOnce(
      new Error("private request details"),
    );
    const report = vi.spyOn(logger, "error").mockImplementation(() => {});

    try {
      const { response } = handle(req("Bearer s3cret"), client);
      const result = await response;
      expect(result.status).toBe(502);
      expect(await result.json()).toEqual({
        ok: false,
        reason: "delivery_job_failed",
      });
      expect(report).toHaveBeenCalledWith(
        "[weekly digest] delivery job threw",
        {
          route: "/api/cron/weekly-digest",
          status: 502,
        },
      );
      expect(client.broadcasts.send).not.toHaveBeenCalled();
    } finally {
      report.mockRestore();
    }
  });

  it("does not build a delivery client without a configured shared lock", async () => {
    const client = fakeClient();
    const createClient = vi.fn(() => client);
    const response = await handleWeeklyDigestRequest(req("Bearer s3cret"), {
      env: ENV,
      stories: STORIES,
      journeys: [],
      now: NOW,
      createClient,
      createLock: () => null,
    });
    expect(response.status).toBe(501);
    expect(createClient).not.toHaveBeenCalled();
  });
  it("answers 401 without the bearer secret and never builds a client", async () => {
    const client = fakeClient();
    for (const header of [undefined, "Bearer wrong", "s3cret"]) {
      const { response, createClient } = handle(req(header), client);
      expect((await response).status).toBe(401);
      expect(createClient).not.toHaveBeenCalled();
    }
    expect(client.broadcasts.create).not.toHaveBeenCalled();
  });

  it.each(["CRON_SECRET", "RESEND_API_KEY", "NEWSLETTER_FROM"])(
    "answers 501 when %s is unset",
    async (name) => {
      const env = { ...ENV, [name]: undefined };
      const client = fakeClient();
      const { response } = handle(req("Bearer s3cret"), client, env);
      expect((await response).status).toBe(501);
      expect(client.broadcasts.create).not.toHaveBeenCalled();
    },
  );
});

describe("weekly digest run", () => {
  it("releases the lease after a thrown upstream failure so a retry can proceed", async () => {
    const client = fakeClient();
    client.broadcasts.list.mockRejectedValueOnce(new Error("offline"));
    const options = {
      client,
      lock: fakeLock(),
      stories: STORIES,
      journeys: [],
      now: NOW,
      segmentId: "seg",
      from: "a@b.co",
      send: false,
    };
    await expect(runWeeklyDigest(options)).rejects.toThrow("offline");
    expect(await runWeeklyDigest(options)).toMatchObject({ status: "drafted" });
  });
  it.each([false, true])(
    "prevents overlapping deliveries when an existing draft is %s",
    async (existingDraft) => {
      const client = fakeClient(
        existingDraft ? [{ id: "bc_draft", name: NAME, status: "draft" }] : [],
      );
      const options = {
        client,
        lock: fakeLock(),
        stories: STORIES,
        journeys: [],
        now: NOW,
        segmentId: "seg",
        from: "a@b.co",
        send: true,
        postalAddress: ADDRESS,
      };
      const results = await Promise.all([
        runWeeklyDigest(options),
        runWeeklyDigest(options),
      ]);
      expect(results.map((result) => result.status).sort()).toEqual([
        "busy",
        "sent",
      ]);
      expect(client.broadcasts.send).toHaveBeenCalledTimes(1);
      expect(client.broadcasts.create).toHaveBeenCalledTimes(
        existingDraft ? 0 : 1,
      );
    },
  );

  it("fails closed when the shared lock cannot be acquired", async () => {
    const client = fakeClient();
    const result = await runWeeklyDigest({
      client,
      lock: {
        acquire: async () => {
          throw new Error("unavailable");
        },
        release: async () => {},
      },
      stories: STORIES,
      journeys: [],
      now: NOW,
      segmentId: "seg",
      from: "a@b.co",
      send: true,
      postalAddress: ADDRESS,
    });
    expect(result).toEqual({ status: "error", step: "lock" });
    expect(client.broadcasts.create).not.toHaveBeenCalled();
    expect(client.broadcasts.send).not.toHaveBeenCalled();
  });

  it("creates a draft and does not send by default", async () => {
    const client = fakeClient();
    const { response } = handle(req("Bearer s3cret"), client);
    const res = await response;
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: "drafted", id: "bc_new" });
    expect(client.broadcasts.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: NAME,
        segmentId: DEFAULT_RESEND_SEGMENT_ID,
        from: ENV.NEWSLETTER_FROM,
        html: expect.stringContaining("{{{RESEND_UNSUBSCRIBE_URL}}}"),
        text: expect.stringContaining("{{{RESEND_UNSUBSCRIBE_URL}}}"),
      }),
    );
    // A draft: the create payload must not ask Resend to send.
    expect(client.broadcasts.create.mock.calls[0][0]).not.toHaveProperty(
      "send",
    );
    expect(client.broadcasts.send).not.toHaveBeenCalled();
  });

  it("uses RESEND_SEGMENT_ID when set", async () => {
    const client = fakeClient();
    await handle(req("Bearer s3cret"), client, {
      ...ENV,
      RESEND_SEGMENT_ID: "seg_custom",
    }).response;
    expect(client.broadcasts.create).toHaveBeenCalledWith(
      expect.objectContaining({ segmentId: "seg_custom" }),
    );
  });

  it("sends only when NEWSLETTER_DIGEST_SEND is exactly 'true'", async () => {
    for (const value of ["1", "TRUE", "yes", ""]) {
      const client = fakeClient();
      await handle(req("Bearer s3cret"), client, {
        ...ENV,
        NEWSLETTER_DIGEST_SEND: value,
      }).response;
      expect(client.broadcasts.send).not.toHaveBeenCalled();
    }
    const client = fakeClient();
    const res = await handle(req("Bearer s3cret"), client, {
      ...ENV,
      NEWSLETTER_DIGEST_SEND: "true",
    }).response;
    expect(await res.json()).toMatchObject({ status: "sent", id: "bc_new" });
    expect(client.broadcasts.send).toHaveBeenCalledWith("bc_new");
  });

  it("is idempotent: a broadcast already named for the week is not recreated", async () => {
    const client = fakeClient([{ id: "bc_old", name: NAME, status: "sent" }]);
    const res = await handle(req("Bearer s3cret"), client, {
      ...ENV,
      NEWSLETTER_DIGEST_SEND: "true",
    }).response;
    expect(await res.json()).toMatchObject({ status: "exists", id: "bc_old" });
    expect(client.broadcasts.create).not.toHaveBeenCalled();
    expect(client.broadcasts.send).not.toHaveBeenCalled();
  });

  it("sends an existing draft when sending is on, leaves it when off", async () => {
    const drafts = [{ id: "bc_draft", name: NAME, status: "draft" }];
    const off = fakeClient(drafts);
    await runWeeklyDigest({
      client: off,
      lock: fakeLock(),
      stories: STORIES,
      journeys: [],
      now: NOW,
      segmentId: "seg",
      from: "a@b.co",
      send: false,
    });
    expect(off.broadcasts.send).not.toHaveBeenCalled();
    expect(off.broadcasts.create).not.toHaveBeenCalled();

    const on = fakeClient(drafts);
    const result = await runWeeklyDigest({
      client: on,
      lock: fakeLock(),
      stories: STORIES,
      journeys: [],
      now: NOW,
      segmentId: "seg",
      from: "a@b.co",
      send: true,
      postalAddress: ADDRESS,
    });
    expect(result).toMatchObject({ status: "sent", id: "bc_draft" });
    expect(on.broadcasts.create).not.toHaveBeenCalled();
  });

  describe("an existing draft is checked against the current footer before sending", () => {
    const drafts = [{ id: "bc_draft", name: NAME, status: "draft" }];
    const run = (client: BroadcastClient, postalAddress = ADDRESS) =>
      runWeeklyDigest({
        client,
        lock: fakeLock(),
        stories: STORIES,
        journeys: [],
        now: NOW,
        segmentId: "seg",
        from: "a@b.co",
        send: true,
        postalAddress,
      });

    it("refuses a draft rendered before the address was added", async () => {
      const client = fakeClient(drafts, savedBodies(null));
      const result = await run(client);
      expect(result).toEqual({
        status: "blocked",
        reason: "stale_draft_footer",
        id: "bc_draft",
        name: NAME,
      });
      expect(client.broadcasts.send).not.toHaveBeenCalled();
      expect(client.broadcasts.create).not.toHaveBeenCalled();
    });

    it("refuses a draft that carries a different, older address", async () => {
      const client = fakeClient(drafts, savedBodies("1 Old Rd, Elsewhere"));
      const result = await run(client);
      expect(result).toMatchObject({
        status: "blocked",
        reason: "stale_draft_footer",
      });
      expect(client.broadcasts.send).not.toHaveBeenCalled();
    });

    it("refuses when only the plain-text body lacks the address", async () => {
      const current = savedBodies(ADDRESS);
      const client = fakeClient(drafts, {
        html: current.html,
        text: savedBodies(null).text,
      });
      expect(await run(client)).toMatchObject({ reason: "stale_draft_footer" });
      expect(client.broadcasts.send).not.toHaveBeenCalled();
    });

    it("refuses when only the HTML body lacks the address", async () => {
      const current = savedBodies(ADDRESS);
      const client = fakeClient(drafts, {
        html: savedBodies(null).html,
        text: current.text,
      });
      expect(await run(client)).toMatchObject({ reason: "stale_draft_footer" });
      expect(client.broadcasts.send).not.toHaveBeenCalled();
    });

    it("does not send when the saved draft cannot be read", async () => {
      const client = fakeClient(drafts);
      client.broadcasts.get.mockResolvedValueOnce({
        data: null,
        error: { message: "boom" },
      } as never);
      expect(await run(client)).toEqual({ status: "error", step: "get" });
      expect(client.broadcasts.send).not.toHaveBeenCalled();
    });

    it("sends a draft whose bodies carry the current address", async () => {
      const client = fakeClient(drafts);
      expect(await run(client)).toMatchObject({
        status: "sent",
        id: "bc_draft",
      });
      expect(client.broadcasts.send).toHaveBeenCalledWith("bc_draft");
    });

    it("never needs the saved draft when it only drafts", async () => {
      const client = fakeClient(drafts, savedBodies(null));
      const result = await runWeeklyDigest({
        client,
        lock: fakeLock(),
        stories: STORIES,
        journeys: [],
        now: NOW,
        segmentId: "seg",
        from: "a@b.co",
        send: false,
        postalAddress: ADDRESS,
      });
      expect(result).toMatchObject({ status: "exists" });
      expect(client.broadcasts.send).not.toHaveBeenCalled();
    });
  });

  it("pages through the broadcast list before deciding the week is new", async () => {
    const client = fakeClient();
    client.broadcasts.list
      .mockResolvedValueOnce({
        data: {
          data: [{ id: "p1", name: "other", status: "sent" }],
          has_more: true,
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          data: [{ id: "p2", name: NAME, status: "draft" }],
          has_more: false,
        },
        error: null,
      });
    const res = await handle(req("Bearer s3cret"), client).response;
    expect(await res.json()).toMatchObject({ status: "exists", id: "p2" });
    expect(client.broadcasts.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ after: "p1" }),
    );
  });

  it("reports upstream failures as 502 without sending", async () => {
    const client = fakeClient();
    client.broadcasts.create.mockResolvedValueOnce({
      data: null,
      error: { message: "boom" },
    } as never);
    const res = await handle(req("Bearer s3cret"), client, {
      ...ENV,
      NEWSLETTER_DIGEST_SEND: "true",
    }).response;
    expect(res.status).toBe(502);
    expect(client.broadcasts.send).not.toHaveBeenCalled();
  });

  it("drafts but never sends when no mailing address is set", async () => {
    const base = {
      lock: fakeLock(),
      stories: STORIES,
      journeys: [],
      now: NOW,
      segmentId: "seg",
      from: "a@b.co",
      send: true,
    };
    for (const postalAddress of [undefined, null, ""]) {
      const fresh = fakeClient();
      const result = await runWeeklyDigest({
        ...base,
        lock: fakeLock(),
        client: fresh,
        postalAddress,
      });
      expect(result).toEqual({
        status: "blocked",
        reason: "no_postal_address",
        id: "bc_new",
        name: NAME,
      });
      expect(fresh.broadcasts.create).toHaveBeenCalledTimes(1);
      expect(fresh.broadcasts.send).not.toHaveBeenCalled();
    }

    const drafted = fakeClient([
      { id: "bc_draft", name: NAME, status: "draft" },
    ]);
    const existing = await runWeeklyDigest({ ...base, client: drafted });
    expect(existing).toMatchObject({ status: "blocked", id: "bc_draft" });
    expect(drafted.broadcasts.send).not.toHaveBeenCalled();
  });

  it("blocks the send through the route when the address env is blank", async () => {
    const client = fakeClient();
    const res = await handle(req("Bearer s3cret"), client, {
      ...ENV,
      NEWSLETTER_DIGEST_SEND: "true",
      NEWSLETTER_POSTAL_ADDRESS: "  ",
    }).response;
    expect(res.status).toBe(412);
    expect(await res.json()).toMatchObject({ ok: false, status: "blocked" });
    expect(client.broadcasts.send).not.toHaveBeenCalled();
  });

  it("skips quietly when the catalog has no eligible story", async () => {
    const client = fakeClient();
    const result = await runWeeklyDigest({
      client,
      lock: fakeLock(),
      stories: [],
      journeys: [],
      now: NOW,
      segmentId: "seg",
      from: "a@b.co",
      send: true,
      postalAddress: ADDRESS,
    });
    expect(result).toEqual({ status: "no_story" });
    expect(client.broadcasts.list).not.toHaveBeenCalled();
  });
});
