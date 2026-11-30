import { describe, expect, it } from "vitest";
import deities from "@/data/deities.json";
import locations from "@/data/locations.json";
import pantheons from "@/data/pantheons.json";
import sources from "@/data/sources.json";
import stories from "@/data/stories.json";
import sitemap from "@/app/sitemap";
import {
  COMPARISON,
  LEARNING_GOALS,
  PASSAGES,
  QUESTIONS,
  SOURCE_NOTES,
  UNIT_ENTITIES,
  UNIT_PATH,
} from "@/lib/classroom-unit";

const ids = (rows: readonly { id: string }[]) => new Set(rows.map((r) => r.id));

describe("Greek vs Norse classroom unit", () => {
  it("links only to catalog entries that exist", () => {
    const have = {
      deities: ids(deities),
      stories: ids(stories),
      locations: ids(locations),
      pantheons: ids(pantheons),
      sources: ids(sources),
    };
    for (const [kind, wanted] of Object.entries(UNIT_ENTITIES)) {
      for (const id of wanted) {
        expect(have[kind as keyof typeof have].has(id), `${kind}:${id}`).toBe(
          true,
        );
      }
    }
  });

  it("has five table rows, two passages and ten numbered questions", () => {
    expect(COMPARISON.map((r) => r.topic)).toEqual([
      "Creation story",
      "Pantheon",
      "Home of the gods",
      "End of the world",
      "Trickster figure",
    ]);
    expect(PASSAGES).toHaveLength(2);
    expect(QUESTIONS.map((q) => q.number)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    for (const q of QUESTIONS) expect(q.answer.length).toBeGreaterThan(0);
  });

  it("uses no em dashes or en dashes in page copy", () => {
    const all = JSON.stringify([
      LEARNING_GOALS,
      COMPARISON,
      PASSAGES,
      QUESTIONS,
      SOURCE_NOTES,
    ]);
    expect(all).not.toMatch(/[–—]/);
  });

  it("is listed in the sitemap", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain(`https://mythosatlas.com${UNIT_PATH}`);
  });
});
