import { beforeEach, describe, expect, it, vi } from "vitest";

const captureMessage = vi.fn();
vi.mock("@sentry/nextjs", () => ({ captureMessage }));

import { POST } from "@/app/api/csp-report/route";

const report = [
  {
    type: "csp-violation",
    body: {
      documentURL: "https://mythosatlas.com/deities/zeus",
      blockedURL: "https://evil.example/x.js",
      effectiveDirective: "script-src-elem",
      disposition: "enforce",
    },
  },
];

function post(body: unknown): Request {
  return new Request("https://mythosatlas.com/api/csp-report", {
    method: "POST",
    headers: { "content-type": "application/reports+json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/csp-report", () => {
  beforeEach(() => {
    captureMessage.mockClear();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://key@o0.ingest.sentry.io/0");
  });

  it("acknowledges a violation without sending it to Sentry (MYTHOS-T)", async () => {
    expect((await POST(post(report))).status).toBe(204);
    expect(captureMessage).not.toHaveBeenCalled();
  });

  it("rejects oversized and malformed bodies", async () => {
    expect((await POST(post("x".repeat(20 * 1024)))).status).toBe(413);
    expect((await POST(post("{not json"))).status).toBe(400);
    expect(captureMessage).not.toHaveBeenCalled();
  });
});
