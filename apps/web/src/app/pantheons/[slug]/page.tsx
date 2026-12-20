import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Printer } from "lucide-react";
import { EditorialByline } from "@/components/content/EditorialByline";
import {
  ArticleStack,
  heroShareClass,
} from "@/components/content/detail-parts";
import {
  ReadingParagraph,
  ReadingProse,
} from "@/components/content/reading-prose";
import { CosmologyDiagram } from "@/components/cosmology/CosmologyDiagram";
import { AboutThisPage } from "@/components/layout/about-this-page";
import {
  ArticleSection,
  AsideLinks,
  DetailHero,
  DetailLayout,
  FactList,
  RelatedFigures,
  type TocItem,
} from "@/components/layout/detail-layout";
import { EntityGallery, EntityList } from "@/components/layout/entity-gallery";
import { SectionHeading } from "@/components/layout/section";
import { CollectionPageJsonLd } from "@/components/seo/JsonLd";
import { ShareButton } from "@/components/sharing/ShareButton";
import type { CitationSourceItem } from "@/components/sources/CitationSourcesList";
import { EntitySources } from "@/components/sources/EntitySources";
import creaturesData from "@/data/creatures.json";
import heroesData from "@/data/heroes.json";
import locationsData from "@/data/locations.json";
import pantheons from "@/data/pantheons.json";
import { resolveCosmology } from "@/lib/cosmology";
import { getDeities, getStories } from "@/lib/data/catalog";
import { hasWorksheet } from "@/lib/data/worksheets";
import { generateEntityAlt } from "@/lib/image-provenance";
import {
  figuresNoun,
  generateBaseMetadata,
  generateNotFoundMetadata,
  shortPantheonName,
  traditionHubTitle,
} from "@/lib/metadata";
import { entryDescription } from "@/lib/seo/description";
import { mythologyName } from "@/lib/seo/entry-titles";
import { getPantheonColor } from "@/lib/pantheon-colors";
import { getCreatureHub, getGoddessHub } from "@/lib/pantheon-hubs";
import { storyHrefIn } from "@/lib/story-context";

interface PantheonData {
  id: string;
  name: string;
  slug: string;
  culture: string;
  region: string;
  description: string | null;
  detailedHistory?: string | null;
  timePeriodStart: number | null;
  timePeriodEnd: number | null;
  imageUrl?: string | null;
  figuresLabel?: string | null;
  livingTradition?: boolean;
  citationSources?: CitationSourceItem[];
}

interface Figure {
  id: string;
  name: string;
  slug: string;
  pantheonId?: string;
  imageUrl?: string | null;
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

const allPantheons = pantheons as unknown as PantheonData[];

/** Answer pages that belong to a tradition, shown beside its hub links. */
const ANSWER_GUIDE_LINKS: Record<
  string,
  Array<{ href: string; label: string }>
> = {
  greek: [
    {
      href: "/guides/greek-gods-family-tree",
      label: "Greek gods family tree",
    },
    {
      href: "/family-tree?pantheon=greek-pantheon",
      label: "Interactive family tree",
    },
    {
      href: "/guides/greek-roman-gods-chart",
      label: "Greek and Roman gods chart",
    },
    {
      href: "/guides/gods-vs-titans",
      label: "Gods vs Titans",
    },
  ],
  roman: [
    {
      href: "/guides/greek-roman-gods-chart",
      label: "Greek and Roman gods chart",
    },
  ],
  norse: [
    {
      href: "/family-tree?pantheon=norse-pantheon",
      label: "Interactive family tree",
    },
    {
      href: "/guides/valhalla-vs-folkvangr",
      label: "Valhalla vs Folkvangr",
    },
  ],
};

// Every valid param is prerendered by generateStaticParams; anything else is a
// 404 served from the static not-found page. (On-demand rendering of unknown
// params would cache HTML carrying one request's CSP nonce.) Alias URLs (ids,
// alternate names, other casings) are redirected by src/proxy.ts.
export const dynamicParams = false;

export async function generateStaticParams() {
  return allPantheons.map((pantheon) => ({ slug: pantheon.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const pantheon = allPantheons.find((p) => p.slug === slug || p.id === slug);

  if (!pantheon) {
    return generateNotFoundMetadata(
      "Pantheon Not Found",
      "The requested pantheon could not be found.",
    );
  }

  const baseDescription =
    pantheon.description ||
    `Explore the ${pantheon.name} from ${pantheon.culture} mythology. Discover the gods, goddesses, and myths of ${pantheon.region}.`;
  // Lead with the phrase searchers type ("greek mythology"), and end on counts
  // taken from the catalog so the snippet says what the page holds.
  const deityCount = getDeities().filter(
    (d) => d.pantheonId === pantheon.id,
  ).length;
  const storyCount = getStories().filter(
    (s) => s.pantheonId === pantheon.id,
  ).length;
  const holdings = [
    deityCount > 0 ? `${deityCount} ${figuresNoun(pantheon)}` : "",
    storyCount > 0
      ? `${storyCount} ${storyCount === 1 ? "story" : "stories"}`
      : "",
  ].filter(Boolean);
  const description = entryDescription(
    mythologyName(pantheon),
    baseDescription,
    {
      suffix: holdings.length ? `${holdings.join(", ")}.` : "",
      mentions: shortPantheonName(pantheon),
    },
  );

  return generateBaseMetadata({
    title: traditionHubTitle(pantheon),
    description: description,
    url: `/pantheons/${pantheon.slug}`,
    // The generated opengraph-image card for this route supplies og:image.
    image: null,
    type: "website",
    keywords: [
      pantheon.name,
      pantheon.culture,
      pantheon.region,
      "mythology",
      "pantheon",
      "gods",
      "goddesses",
      "ancient religion",
      "mythology encyclopedia",
    ],
  });
}

function era(year: number): string {
  return `${Math.abs(year)} ${year < 0 ? "BCE" : "CE"}`;
}

function catalogPeriod(pantheon: PantheonData): string {
  const { timePeriodStart: start, timePeriodEnd: end } = pantheon;
  if (start !== null) {
    if (end === null) return `From ${era(start)}; end date not recorded`;
    return `${era(start)} to ${era(end)}`;
  }
  return end !== null ? `Until ${era(end)}` : "Dates not recorded";
}

/**
 * The cover: the catalog image, preferring the copy served from /public when
 * the catalog points at a remote host (read at build time; pages are static).
 */
function coverImage(pantheon: PantheonData): string | null {
  const url = pantheon.imageUrl ?? null;
  if (url && url.startsWith("/")) return url;
  for (const ext of ["jpg", "png"]) {
    const local = `/pantheons/${pantheon.slug}.${ext}`;
    if (existsSync(join(process.cwd(), "public", local))) return local;
  }
  return url;
}

export default async function PantheonPage({ params }: PageProps) {
  const { slug } = await params;

  const pantheon = allPantheons.find((p) => p.slug === slug || p.id === slug);
  if (!pantheon) {
    notFound();
  }

  if (pantheon.slug !== slug) {
    redirect(`/pantheons/${pantheon.slug}`);
  }

  const figuresLabel = pantheon.figuresLabel || "Deities";
  const deities = getDeities()
    .filter((deity) => deity.pantheonId === pantheon.id)
    .sort((a, b) => (a.importanceRank ?? 999) - (b.importanceRank ?? 999));
  const stories = getStories().filter(
    (story) => story.pantheonId === pantheon.id,
  );
  const places = (
    locationsData as Array<Figure & { locationType: string }>
  ).filter((location) => location.pantheonId === pantheon.id);
  const heroes = (heroesData as Figure[]).filter(
    (hero) => hero.pantheonId === pantheon.id,
  );
  const creatures = (creaturesData as Array<Figure & { habitat?: string }>)
    .filter((creature) => creature.pantheonId === pantheon.id)
    .slice(0, 6);
  const creatureHub = getCreatureHub(pantheon.slug);
  const goddessHub = getGoddessHub(pantheon.slug);
  const hubLinks = [
    ...(ANSWER_GUIDE_LINKS[pantheon.slug] ?? []),
    ...(creatureHub
      ? [
          {
            href: `/pantheons/${pantheon.slug}/creatures`,
            label: `All ${creatureHub.creatures.length} creatures`,
          },
        ]
      : []),
    ...(goddessHub
      ? [
          {
            href: `/pantheons/${pantheon.slug}/goddesses`,
            label: `All ${goddessHub.goddesses.length} goddesses`,
          },
        ]
      : []),
  ];
  const cosmology = resolveCosmology(pantheon.id);
  const accent = getPantheonColor(pantheon.id);
  const cover = coverImage(pantheon);
  const PLACE_LIMIT = 12;

  const toc: TocItem[] = [
    {
      id: "pantheon-about",
      label: pantheon.detailedHistory ? "History and context" : "Context",
    },
    ...(cosmology ? [{ id: "cosmology", label: "Cosmology" }] : []),
    ...(pantheon.citationSources?.length
      ? [{ id: "sources", label: "Sources" }]
      : []),
    ...(deities.length > 0
      ? [{ id: "pantheon-figures", label: figuresLabel }]
      : []),
    ...(stories.length > 0
      ? [{ id: "pantheon-stories", label: "Stories and myths" }]
      : []),
    ...(places.length > 0 ? [{ id: "pantheon-places", label: "Places" }] : []),
  ];

  const facts = (
    <FactList
      facts={[
        { label: "Culture", value: pantheon.culture },
        { label: "Region", value: pantheon.region },
        { label: "Catalog period", value: catalogPeriod(pantheon) },
        { label: figuresLabel, value: String(deities.length) },
        {
          label: "Stories",
          value: stories.length ? String(stories.length) : null,
        },
      ]}
    />
  );

  return (
    <>
      <CollectionPageJsonLd
        name={`${pantheon.name} - ${pantheon.culture} Mythology`}
        description={
          pantheon.description ||
          `Explore the ${pantheon.name} from ${pantheon.culture} mythology.`
        }
        url={`/pantheons/${pantheon.slug}`}
        numberOfItems={deities.length}
      />
      <DetailLayout
        hero={
          <DetailHero
            accentColor={accent}
            imageAspect="landscape"
            image={
              cover
                ? {
                    src: cover,
                    alt: generateEntityAlt({
                      name: pantheon.name,
                      tradition: pantheon.culture,
                      type: "tradition",
                      entityType: "pantheon",
                      slug: pantheon.slug,
                    }),
                  }
                : null
            }
            imageFallback={
              <span
                className="font-serif text-7xl text-gold/70"
                aria-hidden="true"
              >
                {pantheon.name.charAt(0)}
              </span>
            }
            eyebrow={<span>{pantheon.region}</span>}
            title={pantheon.name}
            lede={
              pantheon.description || pantheon.livingTradition ? (
                <>
                  {pantheon.description ? <p>{pantheon.description}</p> : null}
                  {pantheon.livingTradition ? (
                    <p className="mt-3 border-l-2 border-gold/60 pl-3 text-base">
                      A living tradition. People practise this religion today,
                      and many of these figures are still worshipped or
                      honoured. The entries here retell the stories for readers;
                      they do not speak for the communities who keep them.
                    </p>
                  ) : null}
                </>
              ) : null
            }
            actions={
              <>
                <ShareButton
                  surface="pantheon_page"
                  title={`${pantheon.name} - Mythos Atlas`}
                  text={`Explore the ${pantheon.name} of ${pantheon.culture} mythology on Mythos Atlas`}
                  url={`https://mythosatlas.com/pantheons/${pantheon.slug}`}
                  className={heroShareClass}
                />
                {hasWorksheet(pantheon.slug) ? (
                  <Link
                    href={`/pantheons/${pantheon.slug}/worksheet`}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-parchment/25 px-4 type-ui text-parchment transition-colors hover:border-gold/60 hover:bg-white/10"
                  >
                    <Printer aria-hidden="true" className="size-4" />
                    Printable worksheet
                  </Link>
                ) : null}
              </>
            }
          />
        }
        facts={facts}
        toc={toc}
        closer={{
          entityType: "pantheon",
          id: pantheon.id,
          name: pantheon.name,
          pantheonId: pantheon.id,
        }}
        asideLabel={`${pantheon.name} at a glance`}
        aside={
          <>
            <AsideLinks title="Browse this tradition" links={hubLinks} />
            <RelatedFigures
              title="Heroes"
              figures={heroes.slice(0, 6).map((hero) => ({
                name: hero.name,
                href: `/heroes/${hero.slug}`,
                imageUrl: hero.imageUrl,
                meta: "Hero",
              }))}
            />
            <RelatedFigures
              title="Creatures"
              figures={creatures.map((creature) => ({
                name: creature.name,
                href: `/creatures/${creature.slug}`,
                imageUrl: creature.imageUrl,
                meta: creature.habitat,
              }))}
            />
          </>
        }
        after={
          <>
            {deities.length > 0 ? (
              <section
                id="pantheon-figures"
                aria-labelledby="pantheon-figures-heading"
                className="scroll-mt-24"
              >
                <SectionHeading
                  id="pantheon-figures-heading"
                  eyebrow={`${deities.length} in the atlas`}
                  title={figuresLabel}
                  action={{ href: "/deities", label: "All deities" }}
                />
                <EntityGallery
                  columns={6}
                  items={deities.map((deity) => ({
                    name: deity.name,
                    href: `/deities/${deity.slug}`,
                    imageUrl: deity.imageUrl,
                    meta:
                      deity.traditionRole ??
                      deity.domain?.slice(0, 2).join(", "),
                  }))}
                />
              </section>
            ) : null}

            {stories.length > 0 ? (
              <section
                id="pantheon-stories"
                aria-labelledby="pantheon-stories-heading"
                className="scroll-mt-24"
              >
                <SectionHeading
                  id="pantheon-stories-heading"
                  eyebrow={`${stories.length} retold`}
                  title="Stories and myths"
                  action={{ href: "/stories", label: "All stories" }}
                />
                <EntityList
                  columns={2}
                  items={stories.map((story) => ({
                    name: story.title,
                    href: storyHrefIn(story.slug, "pantheon", pantheon.slug),
                    imageUrl: story.imageUrl,
                    meta: story.category,
                    description: story.summary,
                  }))}
                />
              </section>
            ) : null}

            {places.length > 0 ? (
              <section
                id="pantheon-places"
                aria-labelledby="pantheon-places-heading"
                className="scroll-mt-24"
              >
                <SectionHeading
                  id="pantheon-places-heading"
                  eyebrow={
                    places.length > PLACE_LIMIT
                      ? `${PLACE_LIMIT} of ${places.length}`
                      : `${places.length} in the atlas`
                  }
                  title="Sacred places"
                  action={{ href: "/locations", label: "All places" }}
                />
                <EntityGallery
                  columns={6}
                  aspect="square"
                  items={places.slice(0, PLACE_LIMIT).map((place) => ({
                    name: place.name,
                    href: `/locations/${place.id}`,
                    imageUrl: place.imageUrl,
                    meta: place.locationType.replaceAll("_", " "),
                  }))}
                />
              </section>
            ) : null}
          </>
        }
      >
        <ArticleStack>
          <ArticleSection
            id="pantheon-about"
            title={pantheon.detailedHistory ? "History and context" : "Context"}
          >
            {pantheon.detailedHistory ? (
              <ReadingProse markdown={pantheon.detailedHistory} dropCap />
            ) : (
              <ReadingParagraph>{pantheon.description}</ReadingParagraph>
            )}
          </ArticleSection>

          {cosmology ? (
            <ArticleSection
              id="cosmology"
              eyebrow="Cosmology"
              title={cosmology.title}
              reading={false}
            >
              <CosmologyDiagram cosmology={cosmology} accent={accent} />
            </ArticleSection>
          ) : null}

          {pantheon.citationSources?.length ? (
            <ArticleSection id="sources" title="Sources">
              <EntitySources
                citationSources={pantheon.citationSources}
                provenance={false}
              />
            </ArticleSection>
          ) : null}

          <AboutThisPage title="About this guide" size={false}>
            <EditorialByline />
            <p>
              The catalog period is the span of the sources this atlas draws on,
              not the age of the tradition itself. Many traditions are older
              than their first written record, and many are still practised.
            </p>
          </AboutThisPage>
        </ArticleStack>
      </DetailLayout>
    </>
  );
}
