import { describe, expect, it } from "vitest";
import { isInjectedScriptEvent } from "@/lib/sentry-injected-script";

const frame = (filename: string) => ({ filename, lineno: 1 });
const event = (...filenames: string[]) => ({
  exception: { values: [{ stacktrace: { frames: filenames.map(frame) } }] },
});

describe("isInjectedScriptEvent", () => {
  it("drops an event whose every frame is app:/// outside _next", () => {
    expect(isInjectedScriptEvent(event("app:///stories", "app:///stories"))).toBe(
      true,
    );
  });

  it("keeps an event with any first-party frame", () => {
    expect(
      isInjectedScriptEvent(
        event("app:///stories", "app:///_next/static/chunks/main.js"),
      ),
    ).toBe(false);
    expect(
      isInjectedScriptEvent(
        event("app:///stories", "https://mythosatlas.com/_next/x.js"),
      ),
    ).toBe(false);
  });

  it("keeps an event whose frames are all app:///_next/", () => {
    expect(
      isInjectedScriptEvent(event("app:///_next/static/chunks/a.js")),
    ).toBe(false);
  });

  it("keeps events without a stack trace", () => {
    expect(isInjectedScriptEvent({})).toBe(false);
    expect(isInjectedScriptEvent({ exception: { values: [{}] } })).toBe(false);
    expect(
      isInjectedScriptEvent({
        exception: { values: [{ stacktrace: { frames: [] } }] },
      }),
    ).toBe(false);
    expect(isInjectedScriptEvent({ message: "hello" })).toBe(false);
  });

  it("keeps frames with no filename", () => {
    expect(isInjectedScriptEvent(event("app:///stories", ""))).toBe(false);
  });
});
