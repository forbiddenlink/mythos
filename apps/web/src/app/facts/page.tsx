import type { Metadata } from "next";
import { generateBaseMetadata } from "@/lib/metadata";
import { FAQJsonLd } from "@/components/seo/JsonLd";
import facts from "@/data/mythology-facts.json";
import deitiesData from "@/data/deities.json";
import { resolveFestivalDeitySlugs } from "@/lib/antiquity-festivals";
import { PageHeader } from "@/components/layout/page-header";
import { SourcesAndMethod } from "@/components/sources/SourcesAndMethod";
import { FESTIVALS } from "@/lib/antiquity-festivals";
import { catalogPage, type CatalogQuery } from "@/lib/catalog-query";
import { factsPageLinks, factsTotalPages } from "@/lib/facts-pagination";
import { FactsPageClient, type FactDeityInfo } from "./FactsPageClient";

// Computed on the server to keep the 586 KB deities.json out of the client bundle
const DEITY_LOOKUP: Record<string, FactDeityInfo> = {};
for (const d of deitiesData as Array<{
  id: string;
  slug: string;
  name: string;
  pantheonId: string;
  imageUrl?: string | null;
}>) {
  const entry: FactDeityInfo = {
    id: d.id,
    slug: d.slug,
    name: d.name,
    pantheonId: d.pantheonId,
    imageUrl: d.imageUrl ?? null,
  };
  DEITY_LOOKUP[d.id] = entry;
  DEITY_LOOKUP[d.slug] = entry;
}

const FACTS_KEYWORDS = [
  "mythology facts",
  "ancient gods",
  "myth trivia",
  "god facts",
  "mythology trivia",
  "ancient cultures",
  "greek mythology facts",
  "norse mythology facts",
  "ancient festivals",
  "religious calendar antiquity",
];

interface FactsPageProps {
  searchParams: Promise<CatalogQuery>;
}

/** Each page is its own canonical URL and links to its neighbours. */
export async function generateMetadata({
  searchParams,
}: FactsPageProps): Promise<Metadata> {
  const { page, canonical, prev, next } = factsPageLinks(
    catalogPage(await searchParams),
    factsTotalPages(facts.length),
  );
  return {
    ...generateBaseMetadata({
      title:
        page > 1
          ? `Mythology Facts & Ancient Festival Almanac (Page ${page})`
          : "Mythology Facts & Ancient Festival Almanac",
      description:
        "Facts about ancient gods, myths and cultures worldwide, plus an almanac of the seasonal festivals and sacred rites the ancient world observed.",
      url: canonical,
      keywords: FACTS_KEYWORDS,
    }),
    pagination: {
      ...(prev ? { previous: prev } : {}),
      ...(next ? { next } : {}),
    },
  };
}

// Convert facts to FAQ format for rich snippets
// Select a subset of interesting facts to avoid overly large JSON-LD
const faqQuestions = facts.slice(0, 20).map((fact) => {
  // Create a question from the fact by extracting the subject
  const factText = fact.fact;
  let question: string;

  // Generate natural questions based on fact content
  if (factText.includes("named after")) {
    question = `Why is ${factText.split("named after")[0].trim()} named that way?`;
  } else if (factText.includes("because")) {
    question = `Why ${factText
      .split("because")[0]
      .trim()
      .replace(/^The|^A/i, "is the")}?`;
  } else if (factText.includes("known as")) {
    question = `What is ${factText
      .split("known as")[0]
      .trim()
      .replace(/^The|^A/i, "")} known as?`;
  } else {
    // Default: turn statement into a "Did you know" style question
    question = `What is an interesting fact about ${fact.category === "connections" ? "cross-cultural mythology" : fact.category === "language" ? "mythology and language" : fact.category === "origins" ? "deity origins" : "ancient mythology"}?`;
  }

  return {
    question,
    answer: factText,
  };
});

// Deduplicate questions to avoid repetitive FAQ entries
const uniqueFaqQuestions = faqQuestions
  .reduce(
    (acc, item) => {
      if (!acc.find((q) => q.question === item.question)) {
        acc.push(item);
      }
      return acc;
    },
    [] as typeof faqQuestions,
  )
  .slice(0, 10);

export default async function FactsPage({ searchParams }: FactsPageProps) {
  const query = await searchParams;
  return (
    <>
      <FAQJsonLd questions={uniqueFaqQuestions} />
      <PageHeader
        mark="torch"
        eyebrow="Did you know"
        title="Mythology Facts & Ancient Almanac"
        lede={`Curated discoveries about gods, words and rites, and the festival calendars of ${new Set(FESTIVALS.map((f) => f.pantheonId)).size} ancient traditions.`}
      />
      <FactsPageClient
        key={JSON.stringify(query)}
        initialQuery={query}
        facts={facts}
        deityLookup={DEITY_LOOKUP}
        festivalDeitySlugs={resolveFestivalDeitySlugs(deitiesData)}
      />
      <SourcesAndMethod>
        <p>
          Each fact is a short note written for the atlas, and facts do not
          carry citations of their own. The deities linked under a fact are the
          entries it relates to, and those pages list their sources. The
          festival almanac is compiled from the atlas&apos;s own festival
          records.
        </p>
      </SourcesAndMethod>
    </>
  );
}
