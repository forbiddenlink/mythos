/**
 * The weekly myth digest: picks the story of the week and renders the email.
 *
 * Pure and data-free (the caller passes the catalog in), so it is safe to
 * import from routes, pages and tests. The same function feeds the public
 * sample issue at /newsletter and the Resend draft the cron route creates, so
 * what a visitor previews is what subscribers get.
 */
import { findJourneyForPantheon } from "@/lib/journeys";
import {
  SUPPORT_LINE,
  SUPPORT_LINK_TEXT,
  SUPPORT_URL,
  tagEmailUrl,
} from "@/lib/newsletter-email";
import { seededShuffle } from "@/lib/seeded";

export const DIGEST_BASE_URL = "https://mythosatlas.com";

/** Resend replaces this placeholder with a per-recipient unsubscribe link. */
export const RESEND_UNSUBSCRIBE_PLACEHOLDER = "{{{RESEND_UNSUBSCRIBE_URL}}}";

/** Fixed seed for the rotation order; changing it reshuffles every week. */
const ROTATION_SEED = 20261012;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
/** 1970-01-05 was a Monday: the origin for counting whole ISO weeks. */
const FIRST_MONDAY_UTC = Date.UTC(1970, 0, 5);

export interface DigestCitation {
  title: string;
  author?: string;
  book?: string;
  chapter?: string;
  chapters?: string;
  lines?: string;
}

export interface DigestStory {
  id?: string;
  slug: string;
  title: string;
  /** Optional in practice: a few catalog stories lack an excerpt. */
  summary?: string;
  keyExcerpts?: string;
  moralThemes?: readonly string[];
  pantheonId: string;
  citationSources?: readonly DigestCitation[];
  /** Markdown; its first paragraph is the opening of our retelling. */
  fullNarrative?: string;
  /** Ids of other catalog stories this one links to. */
  relatedStories?: readonly string[];
}

export interface DigestJourney {
  slug: string;
  title: string;
  pantheonId: string;
}

export interface WeeklyDigest {
  /** ISO week label, e.g. "2026-W42"; also the idempotency key. */
  weekKey: string;
  subject: string;
  previewText: string;
  html: string;
  text: string;
  storySlug: string;
  /** The same content as structured fields, for rendering the sample page. */
  parts: {
    title: string;
    summary: string;
    excerpt: string;
    citation: string;
    prompt: string;
    /** "What to notice" line; null when the story cites no source. */
    notice: string | null;
    /** "In class" discussion prompt. */
    inClass: string;
    related: { title: string; path: string } | null;
    /** Site-relative paths, for in-app links. */
    storyPath: string;
    journey: { title: string; path: string } | null;
  };
}

/** The footer address block as it appears in the HTML body. */
export function postalAddressHtml(address: string): string {
  return `<p data-postal-address style="font-size:0.8rem;color:#57534e">${escapeHtml(address).replace(/\r?\n/g, "<br>")}</p>`;
}

/** The footer address line as it appears in the plain-text body. */
export function postalAddressText(address: string): string {
  return `Mailing address: ${address.replace(/\s*\r?\n\s*/g, ", ")}`;
}

/** ISO 8601 week (Monday start) for the UTC calendar date of `date`. */
export function isoWeek(date: Date): { year: number; week: number } {
  const day = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  // Shift to the Thursday of this week; its year is the ISO year.
  day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7));
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((day.getTime() - yearStart) / MS_PER_DAY + 1) / 7);
  return { year: day.getUTCFullYear(), week };
}

export function isoWeekKey(date: Date): string {
  const { year, week } = isoWeek(date);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

/** Whole weeks since the first Monday of 1970, for the date's UTC week. */
function weekNumber(date: Date): number {
  const day = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  return Math.floor((day - FIRST_MONDAY_UTC) / (7 * MS_PER_DAY));
}

/** Stories with everything the email shows: summary, excerpt, source, theme. */
export function isDigestEligible(story: DigestStory): boolean {
  return (
    Boolean(story.summary?.trim()) &&
    Boolean(story.keyExcerpts?.trim()) &&
    (story.moralThemes?.length ?? 0) > 0 &&
    formatCitation(story.citationSources) !== null
  );
}

/**
 * The story for the week containing `date`. Walks a fixed shuffled order one
 * step per week, so every eligible story comes up once before any repeats.
 */
export function pickStoryOfTheWeek(
  stories: readonly DigestStory[],
  date: Date,
): DigestStory | null {
  const eligible = stories
    .filter(isDigestEligible)
    .sort((a, b) => a.slug.localeCompare(b.slug));
  if (eligible.length === 0) return null;
  const order = seededShuffle(
    eligible.map((_, i) => i),
    ROTATION_SEED,
  );
  const week = weekNumber(date);
  return eligible[order[((week % order.length) + order.length) % order.length]];
}

/** "Hesiod, Theogony, lines 617-735" from the first usable catalog source. */
export function formatCitation(
  sources: readonly DigestCitation[] | undefined,
): string | null {
  const source = sources?.find((s) => s.title.trim() !== "");
  if (!source) return null;
  const locator = source.lines
    ? `lines ${source.lines}`
    : source.book
      ? `book ${source.book}`
      : source.chapters
        ? `chapters ${source.chapters}`
        : source.chapter
          ? `chapter ${source.chapter}`
          : null;
  return [source.author, source.title, locator]
    .filter((part): part is string => Boolean(part))
    .join(", ");
}

/**
 * A reflection question built from the story's own themes. Catalog themes are
 * short phrases ("justice", "promises should be kept"), so they are quoted
 * rather than slotted into a sentence.
 */
export function reflectionPrompt(themes: readonly string[]): string {
  const quoted = themes.slice(0, 2).map((theme) => `"${theme}"`);
  return `The themes of this story include ${quoted.join(" and ")}. Which do you see most clearly in the telling, and why?`;
}

/** The first prose paragraph of the story's narrative, headings skipped. */
export function openingParagraph(narrative: string | undefined): string | null {
  const paragraph = (narrative ?? "")
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim())
    .find((block) => block !== "" && !block.startsWith("#"));
  if (!paragraph) return null;
  // Plain text only: drop markdown emphasis and link syntax.
  return paragraph
    .replace(/\s*\r?\n\s*/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|\*|_)(?=\S)(.+?)(?<=\S)\1/g, "$2");
}

/** "What to notice" line tied to the story's first cited source. */
export function noticeLine(citation: string | null): string | null {
  if (!citation) return null;
  return `Read ${citation} next to our retelling. Notice what the old text says and what we add.`;
}

/** A class prompt from the story's title and its first two themes. */
export function classPrompt(title: string, themes: readonly string[]): string {
  const [first, second] = themes;
  if (first && second) {
    return `Ask students to compare how "${first}" and "${second}" show up in ${title}.`;
  }
  return `Ask students where "${first}" shows up in ${title}.`;
}

/** The first catalog story this one links to, other than itself. */
function findRelatedStory(
  story: DigestStory,
  stories: readonly DigestStory[],
): DigestStory | null {
  for (const id of story.relatedStories ?? []) {
    const match = stories.find((s) => (s.id ?? s.slug) === id || s.slug === id);
    if (match && match.slug !== story.slug) return match;
  }
  return null;
}

/** Catalog prose may carry em dashes; the email never does. */
function withoutEmDashes(value: string): string {
  return value.replace(/\s*—\s*/g, ", ");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Build the issue for the week containing `date`, or null when no story in
 * the catalog has the fields the email needs.
 */
export function buildWeeklyDigest(
  stories: readonly DigestStory[],
  journeys: readonly DigestJourney[],
  date: Date,
  options: { postalAddress?: string | null } = {},
): WeeklyDigest | null {
  const story = pickStoryOfTheWeek(stories, date);
  if (!story) return null;

  const citation = formatCitation(story.citationSources) as string;
  const journey = findJourneyForPantheon(journeys, story.pantheonId);
  // Eligibility (pickStoryOfTheWeek) guarantees these are present.
  const summary = withoutEmDashes(story.summary ?? "");
  // The catalog's own retelling (never a translated quotation): the opening
  // paragraph of the narrative, or the key excerpt when there is none.
  const excerpt = withoutEmDashes(
    openingParagraph(story.fullNarrative) ?? story.keyExcerpts ?? "",
  );
  const prompt = reflectionPrompt(story.moralThemes ?? []);
  const notice = noticeLine(citation);
  const inClass = withoutEmDashes(
    classPrompt(story.title, story.moralThemes ?? []),
  );
  const relatedStory = findRelatedStory(story, stories);
  const relatedPath = relatedStory ? `/stories/${relatedStory.slug}` : null;
  const storyPath = `/stories/${story.slug}`;
  const journeyPath = journey ? `/journeys/${journey.slug}` : null;
  const campaign = `digest-${isoWeekKey(date)}`;
  const tag = (url: string) => tagEmailUrl(url, campaign);
  const storyUrl = tag(`${DIGEST_BASE_URL}${storyPath}`);
  const journeyUrl = journeyPath
    ? tag(`${DIGEST_BASE_URL}${journeyPath}`)
    : null;
  const relatedUrl = relatedPath ? tag(`${DIGEST_BASE_URL}${relatedPath}`) : null;
  const supportUrl = tag(SUPPORT_URL);
  const postalAddress = options.postalAddress?.trim() || null;
  const subject = `The weekly myth: ${story.title}`;

  const html = [
    '<div style="font-family:Georgia,serif;max-width:36rem;margin:0 auto;line-height:1.6;color:#1c1917">',
    `<p style="font-size:0.8rem;letter-spacing:0.12em;text-transform:uppercase;color:#78350f">Mythos Atlas · The weekly myth</p>`,
    `<h1 style="font-size:1.6rem;margin:0.25rem 0 1rem">${escapeHtml(story.title)}</h1>`,
    `<p>${escapeHtml(summary)}</p>`,
    `<div style="margin:1.25rem 0;padding-left:1rem;border-left:3px solid #b45309"><span style="font-size:0.85rem;color:#57534e">Our retelling</span><br>${escapeHtml(excerpt)}</div>`,
    notice ? `<p><strong>What to notice:</strong> ${escapeHtml(notice)}</p>` : "",
    `<p><strong>To think about:</strong> ${escapeHtml(prompt)}</p>`,
    `<p><strong>In class:</strong> ${escapeHtml(inClass)}</p>`,
    `<p><a href="${escapeHtml(storyUrl)}">Read the full story and its sources</a></p>`,
    journey && journeyUrl
      ? `<p><a href="${escapeHtml(journeyUrl)}">Walk a journey: ${escapeHtml(journey.title)}</a></p>`
      : "",
    relatedStory && relatedUrl
      ? `<p><a href="${escapeHtml(relatedUrl)}">Read next: ${escapeHtml(relatedStory.title)}</a></p>`
      : "",
    '<hr style="border:0;border-top:1px solid #d6d3d1;margin:1.5rem 0">',
    `<p style="font-size:0.85rem;color:#57534e">${SUPPORT_LINE.replace(SUPPORT_LINK_TEXT, `<a href="${escapeHtml(supportUrl)}">${SUPPORT_LINK_TEXT}</a>`)}</p>`,
    `<p style="font-size:0.8rem;color:#57534e">You get this because you signed up at mythosatlas.com. <a href="${RESEND_UNSUBSCRIBE_PLACEHOLDER}">Unsubscribe</a>.</p>`,
    postalAddress
      ? postalAddressHtml(postalAddress)
      : "",
    "</div>",
  ]
    .filter(Boolean)
    .join("\n");

  const text = [
    "MYTHOS ATLAS · THE WEEKLY MYTH",
    "",
    story.title,
    "",
    summary,
    "",
    "Our retelling:",
    excerpt,
    "",
    notice ? `What to notice: ${notice}` : "",
    "",
    `To think about: ${prompt}`,
    "",
    `In class: ${inClass}`,
    "",
    `Read the full story and its sources: ${storyUrl}`,
    journey && journeyUrl
      ? `Walk a journey, ${journey.title}: ${journeyUrl}`
      : "",
    relatedStory && relatedUrl
      ? `Read next, ${relatedStory.title}: ${relatedUrl}`
      : "",
    "",
    "--",
    `${SUPPORT_LINE} ${supportUrl}`,
    "",
    `You get this because you signed up at mythosatlas.com. Unsubscribe: ${RESEND_UNSUBSCRIBE_PLACEHOLDER}`,
    postalAddress
      ? postalAddressText(postalAddress)
      : "",
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");

  return {
    weekKey: isoWeekKey(date),
    subject,
    previewText: summary,
    html,
    text,
    storySlug: story.slug,
    parts: {
      title: story.title,
      summary,
      excerpt,
      citation,
      prompt,
      notice,
      inClass,
      related:
        relatedStory && relatedPath
          ? { title: relatedStory.title, path: relatedPath }
          : null,
      storyPath,
      journey:
        journey && journeyPath
          ? { title: journey.title, path: journeyPath }
          : null,
    },
  };
}
