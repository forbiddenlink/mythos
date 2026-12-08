import { describe, expect, it } from "vitest";
import {
  FACTS_PAGE_SIZE,
  factsPageHref,
  factsPageLinks,
  factsTotalPages,
} from "@/lib/facts-pagination";

describe("factsTotalPages", () => {
  it("is at least 1, even with no facts", () => {
    expect(factsTotalPages(0)).toBe(1);
  });

  it("rounds up partial pages", () => {
    expect(factsTotalPages(FACTS_PAGE_SIZE)).toBe(1);
    expect(factsTotalPages(FACTS_PAGE_SIZE + 1)).toBe(2);
    expect(factsTotalPages(70)).toBe(4);
  });
});

describe("factsPageHref", () => {
  it("keeps page 1 on the bare /facts URL", () => {
    expect(factsPageHref(1)).toBe("/facts");
  });

  it("adds a page param from page 2", () => {
    expect(factsPageHref(2)).toBe("/facts?page=2");
  });

  it("treats anything below 1 as page 1", () => {
    expect(factsPageHref(0)).toBe("/facts");
    expect(factsPageHref(-3)).toBe("/facts");
  });
});

describe("factsPageLinks", () => {
  it("has no prev on the first page and points next at page 2", () => {
    expect(factsPageLinks(1, 4)).toEqual({
      page: 1,
      canonical: "/facts",
      next: "/facts?page=2",
    });
  });

  it("links the first page back to the bare URL from page 2", () => {
    expect(factsPageLinks(2, 4)).toEqual({
      page: 2,
      canonical: "/facts?page=2",
      prev: "/facts",
      next: "/facts?page=3",
    });
  });

  it("has no next on the last page", () => {
    expect(factsPageLinks(4, 4)).toEqual({
      page: 4,
      canonical: "/facts?page=4",
      prev: "/facts?page=3",
    });
  });

  it("clamps an out-of-range page to the last page", () => {
    expect(factsPageLinks(99, 4).canonical).toBe("/facts?page=4");
    expect(factsPageLinks(99, 4).page).toBe(4);
  });

  it("has neither link when everything fits on one page", () => {
    expect(factsPageLinks(1, 1)).toEqual({ page: 1, canonical: "/facts" });
  });
});
