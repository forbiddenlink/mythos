import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CONFIRMATION_STARTING_POINTS,
  confirmationEmail,
} from "@/lib/newsletter";

const CONFIRM_URL = "https://mythosatlas.com/newsletter/confirm?token=tok_en-1";

describe("confirmationEmail", () => {
  const { html, text } = confirmationEmail(CONFIRM_URL);

  it("keeps the signed token intact and tags the confirm link", () => {
    expect(text).toContain(`${CONFIRM_URL}&utm_source=newsletter`);
    expect(text).toContain("utm_campaign=confirmation");
    expect(html).toContain(`${CONFIRM_URL}&amp;utm_source=newsletter`);
  });

  it("tags every mythosatlas.com link as the confirmation campaign", () => {
    const links = text.match(/https:\/\/mythosatlas\.com\S*/g) ?? [];
    expect(links.length).toBe(1 + CONFIRMATION_STARTING_POINTS.length);
    for (const link of links) {
      const url = new URL(link);
      expect(url.searchParams.get("utm_source")).toBe("newsletter");
      expect(url.searchParams.get("utm_medium")).toBe("email");
      expect(url.searchParams.get("utm_campaign")).toBe("confirmation");
    }
    const htmlLinks = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(htmlLinks.length).toBe(links.length);
  });

  it("offers three starting points that are real app routes", () => {
    expect(CONFIRMATION_STARTING_POINTS).toHaveLength(3);
    for (const point of CONFIRMATION_STARTING_POINTS) {
      const page = path.join(
        process.cwd(),
        "src/app",
        point.path,
        "page.tsx",
      );
      expect(existsSync(page), page).toBe(true);
      expect(text).toContain(point.label);
    }
  });

  it("says what to expect and how to leave", () => {
    expect(text).toMatch(/once a week/i);
    expect(text).toMatch(/unsubscribe/i);
    expect(html).toMatch(/once a week/i);
    expect(html).toMatch(/unsubscribe/i);
  });

  it("still tells a wrong recipient to ignore it, and has no em dash", () => {
    expect(text).toContain("If this was not you, ignore this email.");
    expect(text).not.toContain("—");
    expect(html).not.toContain("—");
  });
});
