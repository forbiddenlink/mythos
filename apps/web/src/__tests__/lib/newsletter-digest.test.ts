import { SUPPORT_LINE } from "@/lib/newsletter-email";
import { describe, expect, it } from "vitest";
import {
  RESEND_UNSUBSCRIBE_PLACEHOLDER,
  buildWeeklyDigest,
  formatCitation,
  isoWeek,
  isoWeekKey,
  classPrompt,
  noticeLine,
  openingParagraph,
  pickStoryOfTheWeek,
  reflectionPrompt,
  type DigestJourney,
  type DigestStory,
} from "@/lib/newsletter-digest";

function story(
  slug: string,
  overrides: Partial<DigestStory> = {},
): DigestStory {
  return {
    slug,
    title: `Story ${slug}`,
    summary: `Summary of ${slug}.`,
    keyExcerpts: `Excerpt of ${slug}.`,
    moralThemes: ["justice", "power"],
    pantheonId: "greek-pantheon",
    citationSources: [
      { title: "Theogony", author: "Hesiod", lines: "617-735" },
    ],
    ...overrides,
  };
}

const STORIES = ["a", "b", "c", "d", "e"].map((s) => story(s));
const JOURNEYS: DigestJourney[] = [
  { slug: "odyssey", title: "The Odyssey", pantheonId: "greek-pantheon" },
];

describe("isoWeek", () => {
  it("handles year boundaries", () => {
    expect(isoWeek(new Date("2026-01-01T12:00:00Z"))).toEqual({
      year: 2026,
      week: 1,
    });
    // 2027-01-01 is a Friday, still in the last week of 2026.
    expect(isoWeekKey(new Date("2027-01-01T12:00:00Z"))).toBe("2026-W53");
    expect(isoWeekKey(new Date("2026-10-12T00:00:00Z"))).toBe("2026-W42");
    expect(isoWeekKey(new Date("2026-10-18T23:59:00Z"))).toBe("2026-W42");
    expect(isoWeekKey(new Date("2026-10-19T00:00:00Z"))).toBe("2026-W43");
  });
});

describe("pickStoryOfTheWeek", () => {
  it("is stable within a week and independent of input order", () => {
    const monday = new Date("2026-10-12T08:00:00Z");
    const sunday = new Date("2026-10-18T22:00:00Z");
    const first = pickStoryOfTheWeek(STORIES, monday);
    expect(pickStoryOfTheWeek(STORIES, sunday)).toEqual(first);
    expect(pickStoryOfTheWeek([...STORIES].reverse(), monday)).toEqual(first);
  });

  it("shows every eligible story once before repeating", () => {
    const start = new Date("2026-10-12T08:00:00Z").getTime();
    const slugs = Array.from(
      { length: STORIES.length },
      (_, i) =>
        pickStoryOfTheWeek(STORIES, new Date(start + i * 7 * 86_400_000))?.slug,
    );
    expect(new Set(slugs).size).toBe(STORIES.length);
  });

  it("skips stories missing a source, excerpt or theme", () => {
    const incomplete = [
      story("no-source", { citationSources: [] }),
      story("no-themes", { moralThemes: [] }),
      story("no-excerpt", { keyExcerpts: " " }),
      // A few catalog stories have no excerpt field at all.
      { ...story("undefined-excerpt"), keyExcerpts: undefined },
      { ...story("undefined-themes"), moralThemes: undefined },
    ];
    expect(pickStoryOfTheWeek(incomplete, new Date())).toBeNull();
    expect(buildWeeklyDigest(incomplete, JOURNEYS, new Date())).toBeNull();
  });
});

describe("formatCitation", () => {
  it("joins author, title and locator", () => {
    expect(
      formatCitation([
        { title: "Library", author: "Apollodorus", book: "1.2.1" },
      ]),
    ).toBe("Apollodorus, Library, book 1.2.1");
    expect(formatCitation([{ title: "Theogony" }])).toBe("Theogony");
    expect(formatCitation([])).toBeNull();
  });
});

describe("reflectionPrompt", () => {
  it("uses the story's own themes", () => {
    expect(reflectionPrompt(["justice", "power", "fate"])).toBe(
      'The themes of this story include "justice" and "power". Which do you see most clearly in the telling, and why?',
    );
    expect(reflectionPrompt(["fate"])).toContain('include "fate".');
  });
});

describe("buildWeeklyDigest", () => {
  const date = new Date("2026-10-12T08:00:00Z");

  it("returns subject, html and text with the required parts", () => {
    const digest = buildWeeklyDigest(STORIES, JOURNEYS, date);
    expect(digest).not.toBeNull();
    const { subject, html, text, weekKey, storySlug } = digest!;
    expect(weekKey).toBe("2026-W42");
    expect(subject).toContain("Story");
    for (const body of [html, text]) {
      expect(body).toContain(RESEND_UNSUBSCRIBE_PLACEHOLDER);
      expect(body).toContain(`https://mythosatlas.com/stories/${storySlug}`);
      expect(body).toContain("https://mythosatlas.com/journeys/odyssey");
      expect(body).toContain("Hesiod, Theogony, lines 617-735");
    }
    expect(text).toContain(
      'The themes of this story include "justice" and "power".',
    );
    expect(html).toContain(
      "The themes of this story include &quot;justice&quot; and &quot;power&quot;.",
    );
  });

  it("omits the journey when the tradition has none", () => {
    const digest = buildWeeklyDigest(
      [story("x", { pantheonId: "norse-pantheon" })],
      JOURNEYS,
      date,
    );
    expect(digest?.html).not.toContain("/journeys/");
    expect(digest?.parts.journey).toBeNull();
  });

  it("escapes HTML in catalog text", () => {
    const digest = buildWeeklyDigest(
      [story("x", { title: "A <b>&</b> B" })],
      [],
      date,
    );
    expect(digest?.html).toContain("A &lt;b&gt;&amp;&lt;/b&gt; B");
    expect(digest?.html).not.toContain("<b>&</b>");
  });
});

describe("buildWeeklyDigest with the real catalog", () => {
  it("builds an issue for every week of a year without throwing", async () => {
    const { getJourneys, getStories } = await import("@/lib/data/catalog");
    const start = new Date("2026-01-05T08:00:00Z").getTime();
    for (let week = 0; week < 52; week += 1) {
      const digest = buildWeeklyDigest(
        getStories() as unknown as DigestStory[],
        getJourneys(),
        new Date(start + week * 7 * 86_400_000),
      );
      expect(digest).not.toBeNull();
      expect(digest?.parts.citation).not.toBe("");
    }
  });
});

describe("buildWeeklyDigest retelling", () => {
  const digest = buildWeeklyDigest(
    [
      story("retold", {
        summary: "A god appears — and acts.",
        keyExcerpts: "He emerges from the pillar—neither man nor beast.",
      }),
    ],
    [],
    new Date("2026-11-02T13:00:00Z"),
  );

  it("does not present the catalog retelling as a quotation", () => {
    expect(digest?.text).not.toContain('"He emerges');
    expect(digest?.text).toContain("Our retelling:");
    expect(digest?.text).not.toContain("Source:");
    expect(digest?.html).not.toContain("<blockquote");
    expect(digest?.html).toContain("Our retelling");
  });

  it("sends no em dashes", () => {
    expect(digest?.text).not.toContain("—");
    expect(digest?.html).not.toContain("—");
    expect(digest?.parts.excerpt).toBe(
      "He emerges from the pillar, neither man nor beast.",
    );
    expect(digest?.parts.summary).toBe("A god appears, and acts.");
  });
});

describe("buildWeeklyDigest email links and footer", () => {
  const date = new Date("2026-10-12T08:00:00Z");

  function hrefs(html: string): string[] {
    return [...html.matchAll(/href="([^"]+)"/g)].map((m) =>
      m[1].replaceAll("&amp;", "&"),
    );
  }

  it("tags every mythosatlas.com link with the issue's campaign", () => {
    const digest = buildWeeklyDigest(STORIES, JOURNEYS, date);
    const site = hrefs(digest?.html ?? "").filter(
      (h) => URL.canParse(h) && new URL(h).hostname === "mythosatlas.com",
    );
    expect(site.length).toBeGreaterThanOrEqual(3);
    for (const href of site) {
      const url = new URL(href);
      expect(url.searchParams.get("utm_source")).toBe("newsletter");
      expect(url.searchParams.get("utm_medium")).toBe("email");
      expect(url.searchParams.get("utm_campaign")).toBe(
        `digest-${digest?.weekKey}`,
      );
    }
    const textLinks = (digest?.text ?? "").match(/https:\/\/mythosatlas\.com\S*/g) ?? [];
    expect(textLinks.length).toBe(site.length);
    for (const link of textLinks) expect(link).toContain("utm_source=newsletter");
  });

  it("does not tag the Resend unsubscribe placeholder", () => {
    const digest = buildWeeklyDigest(STORIES, JOURNEYS, date);
    expect(digest?.html).toContain('href="{{{RESEND_UNSUBSCRIBE_URL}}}"');
    expect(digest?.text).toContain("Unsubscribe: {{{RESEND_UNSUBSCRIBE_URL}}}");
  });

  it("keeps the on-site paths in parts free of UTM parameters", () => {
    const digest = buildWeeklyDigest(STORIES, JOURNEYS, date);
    expect(digest?.parts.storyPath).not.toContain("utm_");
    expect(digest?.parts.journey?.path).not.toContain("utm_");
  });

  it("adds a support line linking to /support, tagged, in html and text", () => {
    const digest = buildWeeklyDigest(STORIES, JOURNEYS, date);
    const support = hrefs(digest?.html ?? "").find((h) =>
      h.startsWith("https://mythosatlas.com/support"),
    );
    expect(support).toContain("utm_campaign=digest-");
    expect(digest?.html).toContain("Enjoying the weekly myth?");
    expect(digest?.html).toMatch(/>supporting the project<\/a>/);
    expect(digest?.text).toContain(SUPPORT_LINE);
    expect(digest?.text).toContain("https://mythosatlas.com/support?");
    expect(digest?.html).not.toContain("—");
    expect(digest?.text).not.toContain("—");
  });

  it("omits the postal address block when none is configured", () => {
    const digest = buildWeeklyDigest(STORIES, JOURNEYS, date);
    expect(digest?.html).not.toContain("data-postal-address");
    expect(digest?.text).not.toContain("Mailing address");
  });

  it("renders an escaped postal address in the footer when configured", () => {
    const digest = buildWeeklyDigest(STORIES, JOURNEYS, date, {
      postalAddress: "Example & Co\n1 <Main> St",
    });
    expect(digest?.html).toContain(
      "Example &amp; Co<br>1 &lt;Main&gt; St</p>",
    );
    expect(digest?.html).toContain("data-postal-address");
    expect(digest?.text).toContain("Mailing address: Example & Co, 1 <Main> St");
  });
});

describe("buildWeeklyDigest retelling, source note, class prompt and related link", () => {
  const date = new Date("2026-10-12T08:00:00Z");
  const withRelated = [
    story("main", {
      fullNarrative:
        "## Heading\n\nFirst paragraph <of> the retelling.\nSecond line.\n\nSecond paragraph.",
      relatedStories: ["missing", "other"],
    }),
    story("other", { title: "The Other Tale" }),
  ];
  function build() {
    // Only "main" is eligible to be picked first; "other" is lookup-only.
    const d = buildWeeklyDigest(
      [withRelated[0], { ...withRelated[1], citationSources: [] }],
      [],
      date,
    );
    if (!d) throw new Error("expected a digest");
    return d;
  }

  it("opens with the first paragraph of the narrative under an Our retelling label", () => {
    expect(openingParagraph("## H\n\nOne\ntwo.\n\nThree.")).toBe("One two.");
    expect(openingParagraph("## Only a heading")).toBeNull();
    expect(openingParagraph("The youngest, **Psyche**, saw [Venus](/x) and *wept*.")).toBe(
      "The youngest, Psyche, saw Venus and wept.",
    );
    const d = build();
    expect(d.parts.excerpt).toBe("First paragraph <of> the retelling. Second line.");
    expect(d.text).toContain("Our retelling:\nFirst paragraph <of>");
    expect(d.html).toContain("Our retelling");
    expect(d.html).toContain("First paragraph &lt;of&gt; the retelling.");
    expect(d.html).not.toContain("Second paragraph");
    expect(d.html + d.text).not.toMatch(/translat|quotation/i);
  });

  it("falls back to the key excerpt without a narrative", () => {
    const d = buildWeeklyDigest([story("plain")], [], date);
    expect(d?.parts.excerpt).toBe("Excerpt of plain.");
  });

  it("names a source the story really cites in the What to notice line", () => {
    const d = build();
    expect(d.parts.notice).toContain("Hesiod, Theogony, lines 617-735");
    expect(d.html).toContain("<strong>What to notice:</strong>");
    expect(d.text).toContain("What to notice: Read Hesiod, Theogony");
    expect(noticeLine(null)).toBeNull();
  });

  it("omits the What to notice line when no source is cited", () => {
    expect(noticeLine(formatCitation([]))).toBeNull();
    expect(noticeLine(formatCitation([{ title: " " }]))).toBeNull();
  });

  it("adds a deterministic In class line from the story's themes", () => {
    const d = build();
    const expected =
      'Ask students to compare how "justice" and "power" show up in Story main.';
    expect(d.parts.inClass).toBe(expected);
    expect(d.text).toContain(`In class: ${expected}`);
    expect(d.html).toContain(
      "<strong>In class:</strong> Ask students to compare how &quot;justice&quot;",
    );
    expect(classPrompt("T", ["fate"])).toBe('Ask students where "fate" shows up in T.');
    expect(classPrompt("T", ["a — b", "c"])).toContain("a");
  });

  it("links one related story with the digest marker in html and text", () => {
    const d = build();
    expect(d.parts.related).toEqual({
      title: "The Other Tale",
      path: "/stories/other",
    });
    const href = `https://mythosatlas.com/stories/other?utm_source=newsletter&utm_medium=email&utm_campaign=digest-${d.weekKey}`;
    expect(d.html).toContain(`href="${href.replaceAll("&", "&amp;")}"`);
    expect(d.html).toContain("Read next: The Other Tale");
    expect(d.text).toContain(`Read next, The Other Tale: ${href}`);
  });

  it("omits the related link when no linked story is in the catalog", () => {
    const d = buildWeeklyDigest([withRelated[0]], [], date);
    expect(d?.parts.related).toBeNull();
    expect(d?.html).not.toContain("Read next");
  });

  it("tags every site link in html and text with the digest marker", () => {
    const d = build();
    const links = (d.html + d.text).match(/https:\/\/mythosatlas\.com[^"\s<]*/g) ?? [];
    expect(links.length).toBeGreaterThanOrEqual(6);
    for (const link of links) {
      expect(link).toContain("utm_campaign=digest-2026-W42");
    }
  });
});
