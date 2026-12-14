import { describe, expect, it } from "vitest";
import deities from "@/data/deities.json";
import locations from "@/data/locations.json";
import pantheons from "@/data/pantheons.json";
import sources from "@/data/sources.json";
import stories from "@/data/stories.json";
import sitemap from "@/app/sitemap";
import {
  ACTIVITY_CLAIMS,
  DISCUSSION_QUESTIONS,
  EGYPTIAN_LEARNING_GOALS,
  EGYPTIAN_OBJECTIVE,
  EGYPTIAN_PASSAGES,
  EGYPTIAN_QUESTIONS,
  EGYPTIAN_SOURCE_NOTES,
  EGYPTIAN_UNIT_ENTITIES,
  EGYPTIAN_UNIT_PATH,
  LESSON_PLAN,
  SOURCE_TABLE,
} from "@/lib/classroom-unit-egyptian";

const ids = (rows: readonly { id: string }[]) => new Set(rows.map((r) => r.id));

describe("Egyptian classroom unit", () => {
  it("links only to catalog entries that exist", () => {
    const have = {
      deities: ids(deities),
      stories: ids(stories),
      locations: ids(locations),
      pantheons: ids(pantheons),
      sources: ids(sources),
    };
    for (const [kind, wanted] of Object.entries(EGYPTIAN_UNIT_ENTITIES)) {
      for (const id of wanted) {
        expect(have[kind as keyof typeof have].has(id), `${kind}:${id}`).toBe(
          true,
        );
      }
    }
  });

  it("has two passages, ten numbered questions and a 45-minute plan", () => {
    expect(EGYPTIAN_PASSAGES).toHaveLength(2);
    expect(EGYPTIAN_QUESTIONS.map((q) => q.number)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    for (const q of EGYPTIAN_QUESTIONS) {
      expect(q.answer.length).toBeGreaterThan(0);
    }
    expect(LESSON_PLAN.reduce((sum, s) => sum + s.minutes, 0)).toBe(45);
    expect(SOURCE_TABLE).toHaveLength(5);
  });

  it("uses no em dashes or en dashes in page copy", () => {
    const all = JSON.stringify([
      EGYPTIAN_OBJECTIVE,
      EGYPTIAN_LEARNING_GOALS,
      SOURCE_TABLE,
      EGYPTIAN_PASSAGES,
      ACTIVITY_CLAIMS,
      EGYPTIAN_QUESTIONS,
      DISCUSSION_QUESTIONS,
      LESSON_PLAN,
      EGYPTIAN_SOURCE_NOTES,
    ]);
    expect(all).not.toMatch(/[–—]/);
    expect(all).not.toMatch(/\b(simply|just|easy|easily)\b/i);
  });

  it("is listed in the sitemap", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain(`https://mythosatlas.com${EGYPTIAN_UNIT_PATH}`);
  });
});
