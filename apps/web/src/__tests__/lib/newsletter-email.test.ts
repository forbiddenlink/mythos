import { describe, expect, it } from "vitest";
import {
  getNewsletterPostalAddress,
  SUPPORT_LINE,
  SUPPORT_LINK_TEXT,
  tagEmailUrl,
} from "@/lib/newsletter-email";

describe("tagEmailUrl", () => {
  it("adds the three UTM parameters", () => {
    const url = new URL(
      tagEmailUrl("https://mythosatlas.com/stories", "digest-2026-W42"),
    );
    expect(url.searchParams.get("utm_source")).toBe("newsletter");
    expect(url.searchParams.get("utm_medium")).toBe("email");
    expect(url.searchParams.get("utm_campaign")).toBe("digest-2026-W42");
  });

  it("keeps existing parameters, in order, ahead of the UTM ones", () => {
    const tagged = tagEmailUrl(
      "https://mythosatlas.com/newsletter/confirm?token=abc_DEF-123",
      "confirmation",
    );
    expect(tagged.startsWith("https://mythosatlas.com/newsletter/confirm?token=abc_DEF-123&")).toBe(true);
  });

  it("overwrites UTM parameters already present instead of duplicating", () => {
    const url = new URL(
      tagEmailUrl("https://mythosatlas.com/?utm_source=x", "confirmation"),
    );
    expect(url.searchParams.getAll("utm_source")).toEqual(["newsletter"]);
  });

  it("leaves links to other hosts untouched", () => {
    expect(tagEmailUrl("https://example.com/a", "confirmation")).toBe(
      "https://example.com/a",
    );
  });

  it("returns non-URLs untouched", () => {
    expect(tagEmailUrl("{{{RESEND_UNSUBSCRIBE_URL}}}", "digest")).toBe(
      "{{{RESEND_UNSUBSCRIBE_URL}}}",
    );
  });
});

describe("getNewsletterPostalAddress", () => {
  it("is null when unset or blank", () => {
    expect(getNewsletterPostalAddress({})).toBeNull();
    expect(
      getNewsletterPostalAddress({ NEWSLETTER_POSTAL_ADDRESS: "  " }),
    ).toBeNull();
  });

  it("returns the trimmed value", () => {
    expect(
      getNewsletterPostalAddress({ NEWSLETTER_POSTAL_ADDRESS: " 1 Main St \n" }),
    ).toBe("1 Main St");
  });
});

describe("SUPPORT_LINE", () => {
  it("is short, has no em dash, and contains the link text", () => {
    expect(SUPPORT_LINE).not.toContain("—");
    expect(SUPPORT_LINE).toBe(
      "Enjoying the weekly myth? You can help keep Mythos Atlas going by supporting the project.",
    );
    expect(SUPPORT_LINE).toContain(SUPPORT_LINK_TEXT);
  });
});
