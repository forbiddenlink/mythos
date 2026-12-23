import type { Metadata } from "next";
import Link from "next/link";
import { ClassroomPermission } from "@/components/worksheet/ClassroomPermission";
import { PrintButton } from "@/components/worksheet/PrintButton";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import {
  ACTIVITY_CLAIMS,
  DISCUSSION_QUESTIONS,
  EGYPTIAN_LEARNING_GOALS,
  EGYPTIAN_OBJECTIVE,
  EGYPTIAN_PASSAGES,
  EGYPTIAN_QUESTIONS,
  EGYPTIAN_SOURCE_NOTES,
  EGYPTIAN_UNIT_PATH,
  LESSON_PLAN,
  SOURCE_TABLE,
} from "@/lib/classroom-unit-egyptian";
import { generateBaseMetadata } from "@/lib/metadata";

export const metadata: Metadata = generateBaseMetadata({
  title: "Egyptian Mythology: Free Printable Classroom Unit",
  description:
    "A free printable unit for grades 6 to 12 on Osiris, Isis and the weighing of the heart: a 45-minute plan, a source activity, two readings, ten questions and an answer key. No sign-up.",
  url: EGYPTIAN_UNIT_PATH,
  type: "article",
  keywords: [
    "Egyptian mythology lesson plan",
    "Egyptian mythology worksheet",
    "Osiris and Isis lesson",
    "weighing of the heart activity",
    "mythology lesson plan middle school",
    "mythology lesson plan high school",
  ],
});

const MARK = "inline-block w-40 border-b border-[#1b1a17]/60 align-baseline";
const CELL = "border border-[#1b1a17]/60 p-2";
const HEAD = `${CELL} bg-[#f1eee6] print:bg-transparent`;

export default function EgyptianUnitPage() {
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
            name: "Egyptian mythology unit",
            item: `https://mythosatlas.com${EGYPTIAN_UNIT_PATH}`,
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

      <section
        aria-labelledby="unit-study"
        className="layout-container layout-container-content mt-8 print:hidden"
      >
        <h2 id="unit-study" className="type-h3">
          Study the weighing of the heart
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-6 type-body">
          <li>
            <Link
              href="/stories/weighing-heart/read"
              className="text-gold-text underline underline-offset-4"
            >
              Read the story
            </Link>
          </li>
          <li>
            <Link
              href="/stories/weighing-heart#story-sources"
              className="text-gold-text underline underline-offset-4"
            >
              Check the sources behind the retelling
            </Link>
          </li>
          <li>
            <a
              href="#unit-questions"
              className="text-gold-text underline underline-offset-4"
            >
              Answer the unit questions
            </a>
          </li>
        </ol>
      </section>

      <div className="worksheet mx-auto mt-8 max-w-[52rem] bg-white px-6 py-10 font-body text-[#1b1a17] shadow-xl shadow-black/10 ring-1 ring-black/5 sm:px-12 sm:py-14 md:mt-12 print:mt-0 print:max-w-none print:px-0 print:py-0 print:shadow-none print:ring-0">
        <header
          id="student-handout"
          className="scroll-mt-24 border-b-2 border-[#1b1a17] pb-4"
        >
          <p className="font-sans text-xs font-medium uppercase tracking-[0.2em] text-[#55524a] print:text-black">
            Mythos Atlas · Classroom unit · Grades 6 to 12
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold md:text-4xl">
            Egyptian Gods and the Afterlife
          </h1>
          <p className="mt-1 text-sm text-[#55524a] print:text-black">
            One 45-minute lesson: read, trace the sources, answer.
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
          <p className="mt-1 text-sm">
            <strong>Objective:</strong> {EGYPTIAN_OBJECTIVE}
          </p>
          <p className="mt-2 text-sm">By the end of this unit you can:</p>
          <ul className="mt-3 list-disc space-y-1 pl-6">
            {EGYPTIAN_LEARNING_GOALS.map((goal) => (
              <li key={goal}>{goal}</li>
            ))}
          </ul>
        </section>

        <section
          className="worksheet-section mt-10"
          aria-labelledby="unit-table"
        >
          <h2 id="unit-table" className="font-serif text-xl">
            Who tells the story, and when
          </h2>
          <p className="mt-1 text-sm">
            Egyptian religion is a historical religion that lasted more than
            3,000 years. We know it from texts the Egyptians wrote for tombs and
            from reports by Greek visitors. The two kinds of source do not say
            the same things.
          </p>
          <div className="mt-4 overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                Five ancient sources for Egyptian mythology, with their dates,
                authors and what each gives us
              </caption>
              <thead>
                <tr>
                  <th scope="col" className={`${HEAD} w-[18%]`}>
                    Source
                  </th>
                  <th scope="col" className={`${HEAD} w-[16%]`}>
                    When
                  </th>
                  <th scope="col" className={`${HEAD} w-[22%]`}>
                    Who wrote it
                  </th>
                  <th scope="col" className={HEAD}>
                    What it gives us
                  </th>
                </tr>
              </thead>
              <tbody>
                {SOURCE_TABLE.map((row) => (
                  <tr key={row.source} className="break-inside-avoid align-top">
                    <th scope="row" className={`${CELL} font-semibold`}>
                      {row.source}
                    </th>
                    <td className={CELL}>{row.when}</td>
                    <td className={CELL}>{row.author}</td>
                    <td className={CELL}>{row.gives}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm print:hidden">
            Go deeper on the site:{" "}
            <Link href="/deities/ra" className="underline">
              Ra
            </Link>
            ,{" "}
            <Link href="/deities/osiris" className="underline">
              Osiris
            </Link>
            ,{" "}
            <Link href="/deities/isis" className="underline">
              Isis
            </Link>
            ,{" "}
            <Link href="/deities/set" className="underline">
              Set
            </Link>
            ,{" "}
            <Link href="/deities/horus" className="underline">
              Horus
            </Link>
            ,{" "}
            <Link href="/deities/anubis" className="underline">
              Anubis
            </Link>
            ,{" "}
            <Link href="/deities/maat" className="underline">
              Ma&apos;at
            </Link>
            ,{" "}
            <Link href="/deities/thoth" className="underline">
              Thoth
            </Link>
            ,{" "}
            <Link href="/stories/osiris-myth" className="underline">
              the Osiris myth
            </Link>
            ,{" "}
            <Link href="/stories/weighing-heart" className="underline">
              the weighing of the heart
            </Link>{" "}
            and{" "}
            <Link href="/stories/creation-heliopolis" className="underline">
              the Heliopolitan creation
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
          {EGYPTIAN_PASSAGES.map((passage) => (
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
          aria-labelledby="unit-activity"
        >
          <h2 id="unit-activity" className="font-serif text-xl">
            Activity: source detective
          </h2>
          <p className="mt-1 text-sm">
            Work with a partner. For each claim, write the source it comes from,
            when it was written, and whether the writer was Egyptian or Greek.
            Use the table and the readings.
          </p>
          <div className="mt-4 overflow-x-auto print:overflow-visible">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">
                Four claims to match with a source, a date and the writer
              </caption>
              <thead>
                <tr>
                  <th scope="col" className={`${HEAD} w-[34%]`}>
                    Claim
                  </th>
                  <th scope="col" className={HEAD}>
                    Source, date and writer
                  </th>
                </tr>
              </thead>
              <tbody>
                {ACTIVITY_CLAIMS.map((row, i) => (
                  <tr key={row.claim} className="break-inside-avoid align-top">
                    <th scope="row" className={`${CELL} font-normal`}>
                      {i + 1}. {row.claim}
                    </th>
                    <td className={`${CELL} h-16`} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section
          className="worksheet-section mt-10"
          aria-labelledby="unit-questions"
        >
          <h2 id="unit-questions" className="scroll-mt-24 font-serif text-xl">
            Questions
          </h2>
          <p className="mt-1 text-sm">
            Questions 1 to 5: circle the best answer. Questions 6 to 10: write
            your answer on the lines.
          </p>
          <ol className="mt-4 space-y-6">
            {EGYPTIAN_QUESTIONS.map((q) => (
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
          className="worksheet-section mt-10"
          aria-labelledby="unit-discussion"
        >
          <h2 id="unit-discussion" className="font-serif text-xl">
            Discussion questions
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-6">
            {DISCUSSION_QUESTIONS.map((q) => (
              <li key={q}>{q}</li>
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
          <h3 className="mt-4 font-serif text-lg">Source detective</h3>
          <ol className="mt-2 space-y-2 text-sm">
            {ACTIVITY_CLAIMS.map((row, i) => (
              <li key={row.claim}>
                {i + 1}. {row.answer}
              </li>
            ))}
          </ol>
          <h3 className="mt-6 font-serif text-lg">Questions</h3>
          <ol className="mt-2 space-y-2 text-sm">
            {EGYPTIAN_QUESTIONS.map((q) => (
              <li key={q.number}>
                {q.number}. {q.answer}
              </li>
            ))}
          </ol>

          <h3 className="mt-8 font-serif text-lg">45-minute plan</h3>
          <ol className="mt-2 space-y-2 text-sm">
            {LESSON_PLAN.map((step) => (
              <li key={step.step}>
                <strong>
                  {step.minutes} min · {step.step}.
                </strong>{" "}
                {step.detail}
              </li>
            ))}
          </ol>

          <h3 className="mt-8 font-serif text-lg">Sources behind the facts</h3>
          <ul className="mt-2 list-disc space-y-1 pl-6 text-sm">
            {EGYPTIAN_SOURCE_NOTES.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-[#55524a] print:text-black">
            The readings are original retellings, not quotations. Traditions
            vary between sources and across the thousands of years of Egyptian
            history, so accept well-supported alternatives. More at
            mythosatlas.com/teachers.
          </p>
          <ClassroomPermission />
        </section>
      </div>
    </div>
  );
}
