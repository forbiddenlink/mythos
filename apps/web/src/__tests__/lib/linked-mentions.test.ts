import { describe, expect, it } from "vitest";

import { getLinkedMentionsForDeity } from "@/lib/linked-mentions";

describe("getLinkedMentionsForDeity", () => {
  it("resolves an id to its own deity when another deity shares the name", () => {
    // Greek "apollo" and Roman "apollo-roman" are both named Apollo. The Greek
    // record is featured in two stories by id; the Roman record in none.
    const greekStories = getLinkedMentionsForDeity("apollo").filter(
      (m) => m.kind === "story",
    );
    expect(greekStories.map((m) => m.id).sort()).toEqual([
      "icarus-daedalus",
      "trojan-war",
    ]);

    const romanStories = getLinkedMentionsForDeity("apollo-roman").filter(
      (m) => m.kind === "story",
    );
    expect(romanStories).toEqual([]);
  });

  it("still resolves a unique deity by its name", () => {
    expect(getLinkedMentionsForDeity("Zeus")).toEqual(
      getLinkedMentionsForDeity("zeus"),
    );
  });
});
