import type { Metadata } from "next";
import Link from "next/link";
import { ClassroomPermission } from "@/components/worksheet/ClassroomPermission";
import { PrintButton } from "@/components/worksheet/PrintButton";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import {
  COMPARISON,
  LEARNING_GOALS,
  PASSAGES,
  QUESTIONS,
  SOURCE_NOTES,
  UNIT_PATH,
} from "@/lib/classroom-unit";
import { generateBaseMetadata } from "@/lib/metadata";

export const metadata: Metadata = generateBaseMetadata({
  title: "Greek vs Norse Mythology: Free Printable Classroom Unit",
  description:
    "A free printable unit for grades 6 to 12: learning goals, a Greek and Norse comparison table, two short readings, ten questions and an answer key. No sign-up.",
  url: UNIT_PATH,
  type: "article",
  keywords: [
    "Greek vs Norse mythology lesson",
    "printable mythology unit",
    "mythology lesson plan middle school",
    "mythology lesson plan high school",
    "Greek and Norse mythology worksheet answer key",
  ],
});

const MARK = "inline-block w-40 border-b border-[#1b1a17]/60 align-baseline";

export default function GreekVsNorseUnitPage() {
  return (
    <div
      data-print-page="worksheet"
      className="bg-muted/40 pb-16 print:bg-transparent print:pb-0"
    >
      <BreadcrumbJsonLd
        items={[
          { name: "Home", item: "https://mythosatlas.com" },
          { name: "For teachers", item: "https://mythosatlas.com/teachers" },
          {
            name: "Greek vs Norse mythology unit",
            item: `https://mythosatlas.com${UNIT_PATH}`,
          },
        ]}
      />
      <div className="border-b border-border/70 bg-background print:hidden">
        <div className="layout-container layout-container-content flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="min-w-0">
            <Link
              href="/teachers"
              className="inline-flex min-h-11 items-center type-ui font-medium text-gold-text underline decoration-gold/40 underline-offset-4 hover:decoration-current"
            >
              ← Back to resources for teachers
            </Link>
            <nav aria-label="Unit sections" className="flex flex-wrap gap-x-5">
              <a
                href="#student-handout"
                className="inline-flex min-h-11 items-center type-ui text-gold-text underline underline-offset-4"
              >
                Student handout
              </a>
              <a
                href="#unit-key"
                className="inline-flex min-h-11 items-center type-ui text-gold-text underline underline-offset-4"
              >
                Teacher answer key
              </a>
            </nav>
          </div>
          <PrintButton label="Print unit" />
        </div>
      </div>

      <div className="worksheet mx-auto mt-8 max-w-[52rem] bg-white px-6 py-10 font-body text-[#1b1a17] shadow-xl shadow-black/10 ring-1 ring-black/5 sm:px-12 sm:py-14 md:mt-12 print:mt-0 print:max-w-none print:px-0 print:py-0 print:shadow-none print:ring-0">
        <header
          id="student-handout"
          className="scroll-mt-24 border-b-2 border-[#1b1a17] pb-4"
        >
          <p className="font-sans text-xs font-medium uppercase tracking-[0.2em] text-[#55524a] print:text-black">
            Mythos Atlas · Classroom unit · Grades 6 to 12
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold md:text-4xl">
            Greek vs Norse Mythology
          </h1>
          <p className="mt-1 text-sm text-[#55524a] print:text-black">
            One lesson or two: read, compare, answer.
          </p>
          <p className="mt-4 flex flex-wrap gap-x-10 gap-y-2 font-sans text-sm">
            <span>
              Name <span aria-hidden="true" className={MARK} />
            </span>
            <span>
              Date <span aria-hidden="true" className={MARK} />
            </span>
          </p>
        </header>

        <section
          className="worksheet-section mt-8"
          aria-labelledby="unit-goals"
        >
          <h2 id="unit-goals" className="font-serif text-xl">
            Learning goals
          </h2>
          <p className="mt-1 text-sm">By the end of this unit you can:</p>
          <ul className="mt-3 list-disc space-y-1 pl-6">
            {LEARNING_GOALS.map((goal) => (
              <li key={goal}>{goal}</li>
            ))}
          </ul>
        </section>

        <section
          className="worksheet-section mt-10"
          aria-labelledby="unit-table"
        >
          <h2 id="unit-table" className="font-serif text-xl">
            Compare the traditions
          </h2>
          <p className="mt-1 text-sm">
            Greek mythology comes mostly from poems such as Hesiod&apos;s{" "}
            <em>Theogony</em>. Most Norse mythology comes from Icelandic
            writings of the 1200s, such as Snorri Sturluson&apos;s{" "}
            <em>Prose Edda</em>, written long after the stories began.
          </p>
          <div className="mt-4 overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                Greek and Norse mythology compared on five topics
              </caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="w-[16%] border border-[#1b1a17]/60 bg-[#f1eee6] p-2 print:bg-transparent"
                  >
                    Topic
                  </th>
                  <th
                    scope="col"
                    className="border border-[#1b1a17]/60 bg-[#f1eee6] p-2 print:bg-transparent"
                  >
                    Greek
                  </th>
                  <th
                    scope="col"
                    className="border border-[#1b1a17]/60 bg-[#f1eee6] p-2 print:bg-transparent"
                  >
                    Norse
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.topic} className="break-inside-avoid align-top">
                    <th
                      scope="row"
                      className="border border-[#1b1a17]/60 p-2 font-semibold"
                    >
                      {row.topic}
                    </th>
                    <td className="border border-[#1b1a17]/60 p-2">
                      {row.greek}
                    </td>
                    <td className="border border-[#1b1a17]/60 p-2">
                      {row.norse}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm print:hidden">
            Go deeper on the site:{" "}
            <Link href="/deities/zeus" className="underline">
              Zeus
            </Link>
            ,{" "}
            <Link href="/deities/hermes" className="underline">
              Hermes
            </Link>
            ,{" "}
            <Link href="/deities/odin" className="underline">
              Odin
            </Link>
            ,{" "}
            <Link href="/deities/loki" className="underline">
              Loki
            </Link>
            ,{" "}
            <Link href="/stories/titanomachy" className="underline">
              the Titanomachy
            </Link>
            ,{" "}
            <Link href="/stories/creation-myth-norse" className="underline">
              the Norse creation
            </Link>{" "}
            and{" "}
            <Link href="/stories/ragnarok" className="underline">
              Ragnarok
            </Link>
            .
          </p>
        </section>

        <section
          className="worksheet-section mt-10"
          aria-labelledby="unit-readings"
        >
          <h2 id="unit-readings" className="font-serif text-xl">
            Two short readings
          </h2>
          {PASSAGES.map((passage) => (
            <article
              key={passage.id}
              className="worksheet-section mt-5"
              aria-labelledby={passage.id}
            >
              <h3 id={passage.id} className="font-serif text-lg">
                {passage.title}
              </h3>
              <p className="text-xs text-[#55524a] print:text-black">
                {passage.source}
              </p>
              <div className="mt-2 space-y-3">
                {passage.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </article>
          ))}
        </section>

        <section
          className="worksheet-section mt-10"
          aria-labelledby="unit-questions"
        >
          <h2 id="unit-questions" className="font-serif text-xl">
            Questions
          </h2>
          <p className="mt-1 text-sm">
            Questions 1 to 5: circle the best answer. Questions 6 to 10: write
            your answer on the lines.
          </p>
          <ol className="mt-4 space-y-6">
            {QUESTIONS.map((q) => (
              <li key={q.number} className="break-inside-avoid">
                <p>
                  {q.number}. {q.prompt}
                </p>
                {q.options ? (
                  <ul className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                    {q.options.map((option, i) => (
                      <li key={option}>
                        {String.fromCodePoint(65 + i)}. {option}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="mt-2 space-y-5" aria-hidden="true">
                    <div className="border-b border-[#1b1a17]/40" />
                    <div className="border-b border-[#1b1a17]/40" />
                    {q.number === 10 ? (
                      <div className="border-b border-[#1b1a17]/40" />
                    ) : null}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>

        <section
          className="worksheet-answer-key mt-16 border-t-2 border-dashed border-[#1b1a17]/50 pt-8 print:mt-0 print:border-0 print:pt-0"
          aria-labelledby="unit-key"
        >
          <h2 id="unit-key" className="scroll-mt-24 font-serif text-2xl">
            Answer key (teachers)
          </h2>
          <ol className="mt-4 space-y-2 text-sm">
            {QUESTIONS.map((q) => (
              <li key={q.number}>
                {q.number}. {q.answer}
              </li>
            ))}
          </ol>
          <h3 className="mt-8 font-serif text-lg">Sources behind the facts</h3>
          <ul className="mt-2 list-disc space-y-1 pl-6 text-sm">
            {SOURCE_NOTES.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-[#55524a] print:text-black">
            The readings are original retellings, not quotations. Traditions
            vary between sources, so accept well-supported alternatives. More at
            mythosatlas.com/teachers.
          </p>
          <ClassroomPermission />
        </section>
      </div>
    </div>
  );
}
