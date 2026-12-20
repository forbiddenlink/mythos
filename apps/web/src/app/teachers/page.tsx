import type { Metadata } from "next";
import Link from "next/link";
import { EntityCard, EntityGrid } from "@/components/entities/EntityCard";
import { EGYPTIAN_UNIT_PATH } from "@/lib/classroom-unit-egyptian";
import { UNIT_PATH } from "@/lib/classroom-unit";
import { AboutThisPage } from "@/components/layout/about-this-page";
import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";
import { ItemListJsonLd } from "@/components/seo/JsonLd";
import { getPantheons, getStories, getTraditions } from "@/lib/data/catalog";
import { getWorksheetSlugs } from "@/lib/data/worksheets";
import { getBlurHash } from "@/lib/image-blur";
import { generateBaseMetadata, shortPantheonName } from "@/lib/metadata";
import {
  fleschKincaidGrade,
  READING_BANDS,
  readingBand,
} from "@/lib/reading-level";
import {
  COMPARISON_EXTENSION,
  standardUrl,
  WORKSHEET_STANDARDS,
} from "@/lib/worksheet-standards";
import { listGuides } from "../study/_guides";

export const metadata: Metadata = generateBaseMetadata({
  title: "Mythology for Teachers: Printable Worksheets and Tools",
  description:
    "Free printable mythology worksheets with answer keys for Greek, Norse, Egyptian and more, plus study guides, quizzes and ready-made citations.",
  url: "/teachers",
  keywords: [
    "mythology worksheets",
    "Greek mythology worksheet",
    "mythology lesson resources",
    "printable mythology activities",
  ],
});

const CLASSROOM_UNITS = [
  {
    title: "Greek vs Norse mythology",
    href: UNIT_PATH,
    description:
      "Compare how Greek and Norse stories explain creation, divine power and the fate of the world.",
  },
  {
    title: "Egyptian gods and the afterlife",
    href: EGYPTIAN_UNIT_PATH,
    description:
      "Trace the story of Osiris and the weighing of the heart through two readings and a source activity.",
  },
] as const;

const TOOLS = [
  {
    title: "Quizzes",
    href: "/quiz",
    body: "Multiple-choice rounds on figures, symbols and domains. Wrong answers name the right one, and students can add the figures they missed to a review deck.",
  },
  {
    title: "Daily review",
    href: "/review",
    body: "Spaced-repetition flashcards built from what each student has read. Progress stays in their own browser, with no account or sign-in.",
  },
  {
    title: "Citations",
    href: "/sources",
    body: "Deity and story entries have a Cite this page control with MLA, APA and Chicago formats. The sources page lists the ancient texts and modern scholarship the atlas draws on.",
  },
  {
    title: "Compare Persephone’s sources",
    href: "/stories/abduction-of-persephone#versions",
    body: "Ask students to find how much of the year Persephone spends below in the Homeric Hymn and in Ovid. Have them cite the passage that supports each answer.",
  },
  {
    title: "Reading paths",
    href: "/paths",
    body: "Ordered routes through a tradition or theme, for a unit that runs over several lessons.",
  },
] as const;

/** Every retelling, graded by formula and grouped into school-grade bands. */
function storiesByReadingLevel() {
  const pantheons = new Map(getPantheons().map((p) => [p.id, p]));
  const graded = getStories()
    .map((story) => ({
      slug: story.slug,
      title: story.title,
      tradition: shortPantheonName(pantheons.get(story.pantheonId)),
      grade: fleschKincaidGrade(story.fullNarrative),
    }))
    .sort((a, b) => a.grade - b.grade || a.title.localeCompare(b.title));
  return READING_BANDS.map((band) => ({
    band,
    stories: graded.filter((story) => readingBand(story.grade) === band),
  })).filter((group) => group.stories.length > 0);
}

export default function TeachersPage() {
  const worksheetSlugs = new Set(getWorksheetSlugs());
  const traditions = getTraditions().filter((p) => worksheetSlugs.has(p.slug));
  const studyGuides = listGuides();
  const readingLevels = storiesByReadingLevel();

  return (
    <>
      <ItemListJsonLd
        name="Mythos Atlas printable worksheets"
        description="Printable mythology worksheets with answer keys, one per tradition."
        url="/teachers"
        items={traditions.map((pantheon, index) => ({
          name: `${pantheon.name} worksheet`,
          url: `/pantheons/${pantheon.slug}/worksheet`,
          position: index + 1,
        }))}
      />
      <PageHero
        mark="codex"
        tagline="For teachers"
        title="Mythology for the Classroom"
        description="Printable worksheets with answer keys, study guides and citations. Free, with no sign-up for you or your students."
        count={`${traditions.length} worksheets`}
      />
      <Container className="pt-8 pb-12 md:pt-10">
        <nav
          aria-label="Classroom resources"
          className="mb-8 flex flex-wrap gap-x-6 gap-y-2 border-b border-border pb-4"
        >
          <a
            href="#teachers-units"
            className="inline-flex min-h-11 items-center text-gold-text underline underline-offset-4"
          >
            Lesson units
          </a>
          <a
            href="#teachers-worksheets"
            className="inline-flex min-h-11 items-center text-gold-text underline underline-offset-4"
          >
            Worksheets
          </a>
          <a
            href="#teachers-tools"
            className="inline-flex min-h-11 items-center text-gold-text underline underline-offset-4"
          >
            Classroom tools
          </a>
          <a
            href="#teachers-reading"
            className="inline-flex min-h-11 items-center text-gold-text underline underline-offset-4"
          >
            Stories by reading level
          </a>
          {studyGuides.length > 0 && (
            <a
              href="#teachers-study"
              className="inline-flex min-h-11 items-center text-gold-text underline underline-offset-4"
            >
              Study guides
            </a>
          )}
        </nav>
        <section aria-labelledby="teachers-units" className="mb-14">
          <h2 id="teachers-units" className="page-section-title scroll-mt-24">
            Lesson units
          </h2>
          <p className="mt-2 max-w-prose text-muted-foreground">
            Printable readings, questions and answer keys for grades 6 to 12.
          </p>
          <ul className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-2">
            {CLASSROOM_UNITS.map((unit) => (
              <li key={unit.href} className="border-t border-border pt-4">
                <h3 className="font-serif text-xl font-semibold">
                  <Link
                    href={unit.href}
                    className="inline-flex min-h-11 items-center underline decoration-gold/40 underline-offset-4 hover:decoration-current"
                  >
                    {unit.title}
                  </Link>
                </h3>
                <p className="text-muted-foreground">{unit.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="teachers-worksheets" className="mb-14">
          <h2
            id="teachers-worksheets"
            className="page-section-title scroll-mt-24"
          >
            Printable worksheets
          </h2>
          <p className="mt-2 mb-6 max-w-prose text-muted-foreground">
            One sheet per tradition: match figures to their roles, complete
            family relationships, fill in a word bank and answer short
            questions. The answer key prints on its own page, on A4 or US
            Letter. To assign one, open the worksheet and use Share to Google
            Classroom.
          </p>
          <EntityGrid>
            {traditions.map((pantheon, index) => (
              <EntityCard
                key={pantheon.slug}
                href={`/pantheons/${pantheon.slug}/worksheet`}
                title={`${pantheon.name} worksheet`}
                image={
                  pantheon.imageUrl?.startsWith("/")
                    ? pantheon.imageUrl
                    : undefined
                }
                blurHash={getBlurHash(pantheon.imageUrl)}
                aspect="landscape"
                priority={index < 3}
                headingLevel="h3"
                description={pantheon.region}
                meta="Worksheet and answer key"
              />
            ))}
          </EntityGrid>
          <details className="mt-6 rounded-lg border border-border/70 bg-card">
            <summary className="flex min-h-11 cursor-pointer items-center px-5 py-3 font-serif text-lg">
              Common Core reading standards
            </summary>
            <div className="border-t border-border/70 px-5 py-4">
              <p className="max-w-prose text-sm text-muted-foreground">
                Every worksheet has the same sections, so the same standards
                apply to each. Grade 4 and grade 6 codes are shown. RI.4.1 and
                RL.4.2 continue at grades 5, 7 and 8 with the same skill at a
                higher level; RL.4.4 and RL.6.3 change focus at other grades.
                This is a draft alignment, so check the fit for your own class.
              </p>
              <dl className="mt-4 space-y-4">
                {WORKSHEET_STANDARDS.map((entry) => (
                  <div key={entry.section}>
                    <dt className="font-medium">{entry.label}</dt>
                    <dd className="mt-1 text-sm text-muted-foreground">
                      {entry.practice}
                    </dd>
                    <dd className="mt-2">
                      <ul className="space-y-1 text-sm">
                        {entry.standards.map((standard) => (
                          <li key={standard.code}>
                            <a
                              href={standardUrl(standard.code)}
                              className="font-medium text-gold-text underline underline-offset-4"
                            >
                              {standard.code}
                            </a>{" "}
                            <span className="text-muted-foreground">
                              {standard.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 max-w-prose text-sm text-muted-foreground">
                Extension: hand out worksheets from two traditions and have
                students compare a figure or story across them (
                <a
                  href={standardUrl(COMPARISON_EXTENSION.code)}
                  className="font-medium text-gold-text underline underline-offset-4"
                >
                  {COMPARISON_EXTENSION.code}
                </a>
                ).
              </p>
            </div>
          </details>
        </section>

        <section aria-labelledby="teachers-tools" className="mb-14">
          <h2 id="teachers-tools" className="page-section-title scroll-mt-24">
            Classroom tools
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {TOOLS.map((tool) => (
              <li
                key={tool.href}
                className="rounded-lg border border-border/70 bg-card p-5"
              >
                <h3 className="font-serif text-xl">
                  <Link
                    href={tool.href}
                    className="underline decoration-gold/40 underline-offset-4 hover:decoration-current"
                  >
                    {tool.title}
                  </Link>
                </h3>
                <p className="mt-2 text-muted-foreground">{tool.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="teachers-reading" className="mb-14">
          <h2 id="teachers-reading" className="page-section-title scroll-mt-24">
            Stories by reading level
          </h2>
          <p className="mt-2 mb-6 max-w-prose text-muted-foreground">
            Every retelling, grouped by its Flesch-Kincaid grade: a formula over
            sentence length and syllables per word, computed from the text. It
            measures how hard the prose is to read, not how mature the story is,
            so read a story before you assign it.
          </p>
          <div className="space-y-3">
            {readingLevels.map(({ band, stories }) => (
              <details
                key={band.id}
                className="rounded-lg border border-border/70 bg-card"
              >
                <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 px-5 py-3 font-serif text-lg">
                  <span>{band.label}</span>
                  <span className="type-meta text-muted-foreground">
                    {stories.length}{" "}
                    {stories.length === 1 ? "story" : "stories"}
                  </span>
                </summary>
                <ul className="grid gap-x-8 gap-y-2 border-t border-border/70 px-5 py-4 sm:grid-cols-2">
                  {stories.map((story) => (
                    <li key={story.slug}>
                      <Link
                        href={`/stories/${story.slug}`}
                        className="underline decoration-gold/40 underline-offset-4 hover:decoration-current"
                      >
                        {story.title}
                      </Link>{" "}
                      <span className="text-sm text-muted-foreground">
                        {story.tradition}, grade {story.grade.toFixed(1)}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>

        {studyGuides.length > 0 ? (
          <section aria-labelledby="teachers-study">
            <h2 id="teachers-study" className="page-section-title scroll-mt-24">
              Study guides
            </h2>
            <p className="mt-2 mb-6 max-w-prose text-muted-foreground">
              Step-by-step routes through a figure, a tradition or a comparison,
              with the entries and sources to read at each step.
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {studyGuides.map((guide) => (
                <li key={guide.slug}>
                  <Link
                    href={`/study/${guide.slug}`}
                    className="block rounded-lg border border-border/70 bg-card p-4 transition-colors hover:border-gold/60"
                  >
                    <span className="font-serif text-lg">{guide.title}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {guide.description}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <NewsletterSignup
          placement="teachers"
          className="mt-14 border-t border-border pt-6"
          title="One myth a week, by email"
          description="Optional, and separate from the worksheets, which need no sign-up. A short email with one myth, its sources and a question to think about. Unsubscribe any time."
        />
      </Container>
      <AboutThisPage title="About these resources">
        <p>
          The worksheets are built from the same catalog as the atlas, so every
          figure on a sheet has its own entry, with sources, for students who
          want to read further. Entries on living traditions say so, and retell
          the stories without speaking for the communities who keep them.
          Spotted an error, or need a sheet for a tradition that is not here
          yet? <Link href="/contact">Get in touch</Link>.
        </p>
      </AboutThisPage>
    </>
  );
}
