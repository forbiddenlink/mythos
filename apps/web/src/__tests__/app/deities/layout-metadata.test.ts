import { describe, expect, it } from "vitest";
import { metadata } from "@/app/deities/layout";
import { getDeities, getTraditionCount } from "@/lib/data/catalog";
import { TITLE_BUDGET } from "@/lib/seo/entry-titles";

describe("/deities metadata", () => {
  it("carries the live deity count and matches list-style searches", () => {
    const title = (metadata.title as { default: string }).default;
    expect(title).toContain(`${getDeities().length} Deities`);
    expect(title.toLowerCase()).toContain("all gods");
    expect(title.length).toBeLessThanOrEqual(TITLE_BUDGET);
  });

  it("states the counts in the description", () => {
    expect(metadata.description).toContain(`${getDeities().length} gods`);
    expect(metadata.description).toContain(
      `${getTraditionCount()} mythologies`,
    );
  });
});
