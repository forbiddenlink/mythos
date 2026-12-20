import Link from "next/link";
import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { getJourneys, getStories } from "@/lib/data/catalog";
import { generateBaseMetadata } from "@/lib/metadata";
import { buildWeeklyDigest } from "@/lib/newsletter-digest";

export const metadata = generateBaseMetadata({
  title: "The weekly myth: a sample issue",
  description:
    "See what the Mythos Atlas weekly email contains: one myth, a passage with its source, and a question to think about.",
  url: "/newsletter",
});

// The sample is this week's issue. Render per request, not with `revalidate`:
// regenerated HTML carries new inline scripts that miss the build-time CSP
// hashes, so the browser blocks them and the page never hydrates.
export const dynamic = "force-dynamic";

const linkClass =
  "text-gold-text underline decoration-gold/45 underline-offset-4 hover:decoration-current";

export default function NewsletterPage() {
  const digest = buildWeeklyDigest(getStories(), getJourneys(), new Date());

  return (
    <div className="min-h-screen">
      <PageHeader
        eyebrow="The weekly myth"
        title="A sample issue"
        lede="One email a week: a myth, a passage with its source, and a question to think about. Unsubscribe any time from any email."
      />
      <Container size="reading" className="section-space">
        {digest ? (
          <article aria-label={digest.parts.title} className="space-y-5">
            <p className="type-meta text-muted-foreground">
              This week&rsquo;s issue ({digest.weekKey})
            </p>
            <h2 className="page-section-title">{digest.parts.title}</h2>
            <p className="type-reading">{digest.parts.summary}</p>
            <div className="border-l-2 border-gold/50 pl-4 type-reading">
              <p className="mb-2 type-meta text-muted-foreground">
                Our retelling
              </p>
              {digest.parts.excerpt}
            </div>
            {digest.parts.notice ? (
              <p className="type-reading">
                <strong>What to notice:</strong> {digest.parts.notice}
              </p>
            ) : null}
            <p className="type-reading">
              <strong>To think about:</strong> {digest.parts.prompt}
            </p>
            <p className="type-reading">
              <strong>In class:</strong> {digest.parts.inClass}
            </p>
            <p className="type-ui">
              <Link href={digest.parts.storyPath} className={linkClass}>
                Read the full story and its sources
              </Link>
              {digest.parts.journey ? (
                <>
                  {" · "}
                  <Link href={digest.parts.journey.path} className={linkClass}>
                    Walk a journey: {digest.parts.journey.title}
                  </Link>
                </>
              ) : null}
              {digest.parts.related ? (
                <>
                  {" · "}
                  <Link href={digest.parts.related.path} className={linkClass}>
                    Read next: {digest.parts.related.title}
                  </Link>
                </>
              ) : null}
            </p>
          </article>
        ) : (
          <p className="type-reading text-muted-foreground">
            A sample issue is not available right now.
          </p>
        )}
        <div
          id="newsletter-signup"
          className="mt-10 scroll-mt-24 border-t border-border pt-6"
        >
          <NewsletterSignup
            placement="newsletter_page"
            title="Get the next issue"
            description="One email a week: one myth, its sources and a question to think about. Unsubscribe any time."
          />
        </div>
      </Container>
    </div>
  );
}
