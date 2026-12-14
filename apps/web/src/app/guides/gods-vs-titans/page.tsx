import type { Metadata } from "next";
import Link from "next/link";
import {
  GuideContents,
  GuideFaq,
  GuideNextSteps,
  GuideReading,
  GuideSection,
} from "@/components/guides/GuideParts";
import { PageHero } from "@/components/layout/page-hero";
import { GuideJsonLd } from "@/components/seo/JsonLd";
import { guideEntity } from "@/lib/guide-entities";
import { getGuide } from "@/lib/guides";
import { generateBaseMetadata } from "@/lib/metadata";
import { citedWork } from "@/lib/seo/cited-works";

const SLUG = "gods-vs-titans";
const guide = getGuide(SLUG)!;
const URL = `/guides/${SLUG}`;

export const metadata: Metadata = generateBaseMetadata({
  title: guide.title,
  description:
    "What is the difference between a god and a Titan in Greek mythology? The Titans are the generation of gods born of Gaia and Ouranos, and the Olympians are their children who overthrew them. The twelve Titans, the Olympians, the ten-year Titanomachy and what happened to the losers, with the Hesiod lines behind each point.",
  url: URL,
  type: "article",
  image: null,
  keywords: [
    "difference between gods and titans",
    "titans vs olympians",
    "are titans gods",
    "greek titans list",
    "twelve titans",
    "titanomachy",
    "what happened to the titans",
  ],
  articleSection: "Guides",
});

const linkClass =
  "text-foreground underline decoration-gold/50 underline-offset-4 hover:text-gold-text hover:decoration-current";

function DeityLink({ id }: Readonly<{ id: string }>) {
  const entity = guideEntity("deity", id);
  return (
    <Link href={entity.href} className={linkClass}>
      {entity.name}
    </Link>
  );
}

function PlaceLink({ id }: Readonly<{ id: string }>) {
  const entity = guideEntity("location", id);
  return (
    <Link href={entity.href} className={linkClass}>
      {entity.name}
    </Link>
  );
}

/** Hesiod's list of the twelve Titans (Theogony 133-138), in his order. */
const TITAN_ROWS: Array<{
  name: string;
  /** Catalog id when the atlas has an entry; otherwise plain text. */
  id?: string;
  note: string;
  passage: string;
}> = [
  {
    name: "Oceanus",
    note: "Marries his sister Tethys. Their children are the rivers and the Oceanids, including Styx, who is first to join Zeus.",
    passage: "Theogony 337-370, 383-403",
  },
  {
    name: "Coeus",
    note: "With Phoebe, parent of Leto and Asteria.",
    passage: "Theogony 404-410",
  },
  {
    name: "Crius",
    note: "Father of Astraeus, Pallas and Perses by Eurybia.",
    passage: "Theogony 375-377",
  },
  {
    name: "Hyperion",
    note: "With Theia, father of Helios, Selene and Eos.",
    passage: "Theogony 371-374",
  },
  {
    name: "Iapetus",
    note: "Father of Atlas, Menoetius, Prometheus and Epimetheus.",
    passage: "Theogony 507-511",
  },
  {
    name: "Theia",
    note: "Mother of Helios, Selene and Eos by Hyperion.",
    passage: "Theogony 371-374",
  },
  {
    id: "rhea",
    name: "Rhea",
    note: "Marries Cronus and bears Hestia, Demeter, Hera, Hades, Poseidon and Zeus.",
    passage: "Theogony 453-458",
  },
  {
    name: "Themis",
    note: "Becomes Zeus's second wife and mother of the Horai and the Moirai.",
    passage: "Theogony 901-906",
  },
  {
    name: "Mnemosyne",
    note: "Bears the nine Muses to Zeus.",
    passage: "Theogony 915-917",
  },
  {
    name: "Phoebe",
    note: "With Coeus, mother of Leto and Asteria.",
    passage: "Theogony 404-410",
  },
  {
    id: "tethys",
    name: "Tethys",
    note: "Marries Oceanus and bears the rivers and the Oceanids.",
    passage: "Theogony 337-370",
  },
  {
    id: "cronus",
    name: "Cronus",
    note: "The youngest. Castrates Ouranos, takes the throne, and swallows his own children until Zeus is hidden away.",
    passage: "Theogony 154-182, 453-467",
  },
];

const QUESTIONS = [
  {
    question: "What is the difference between a god and a Titan?",
    answer:
      "In Hesiod's Theogony a Titan is a god of the older generation. The twelve Titans are children of Gaia and Ouranos, and Zeus and his siblings are the Titans Cronus and Rhea's children, who took power from them in a ten-year war (Theogony 133-138, 453-458, 617-735). The difference is when they were born and who won, not what they are.",
  },
  {
    question: "Are the Titans gods?",
    answer:
      "Yes. Hesiod calls them gods and treats them as immortal, and several of them keep honors under Zeus's rule, such as Themis and Mnemosyne, who bear him children (Theogony 901-917). No ancient source makes Titans a different kind of being from the Olympians. Later writers sometimes use 'Titan' loosely for giants or for any pre-Olympian figure.",
  },
  {
    question: "Who were the twelve Titans?",
    answer:
      "Hesiod names six sons and six daughters: Oceanus, Coeus, Crius, Hyperion, Iapetus and Cronus, and Theia, Rhea, Themis, Mnemosyne, Phoebe and Tethys (Theogony 133-138). Apollodorus lists the same sons and seven daughters, adding Dione (Bibliotheca 1.1.3).",
  },
  {
    question: "Who won the Titanomachy?",
    answer:
      "Zeus and the Olympians. The war lasted ten years until Zeus freed the three Hundred-Handers from Tartarus, who buried the Titans under hurled boulders. The Titans were then bound in Tartarus (Theogony 617-735; Apollodorus, Bibliotheca 1.2.1).",
  },
  {
    question: "Are Prometheus and Atlas Titans?",
    answer:
      "They belong to the Titan generation, but Hesiod does not call them Titans. He makes them sons of the Titan Iapetus, so they are the second generation, like Helios and Selene (Theogony 507-511). Many modern sources, including this atlas, label both as Titans for short.",
  },
  {
    question: "Were all the Titans sent to Tartarus?",
    answer:
      "No. Hesiod has Zeus honor those who sided with him, and Themis and Mnemosyne become his consorts (Theogony 392-396, 901-917). Other figures of the Titan generation are punished in other ways: Atlas holds up the sky and Prometheus is chained to a rock (Theogony 517-534).",
  },
  {
    question: "Is Hades a Titan?",
    answer:
      "No. Hades is a son of Cronus and Rhea and a brother of Zeus, so he belongs to the Olympian generation even though he does not sit among the twelve on Olympus (Theogony 453-458).",
  },
  {
    question: "Is Helios a Titan?",
    answer:
      "Hesiod makes Helios a son of the Titans Hyperion and Theia, so he is the child of Titans, not a Titan himself (Theogony 371-374). Later writers often call him a Titan anyway.",
  },
];

export default function GodsVsTitansGuide() {
  const citations = [
    "theogony",
    "library-apollodorus",
    "iliad",
    "works-and-days",
  ]
    .map(citedWork)
    .filter((work) => work !== undefined);

  return (
    <>
      <GuideJsonLd
        headline={guide.title}
        description={guide.description}
        url={URL}
        about={["cronus", "rhea", "zeus", "gaia"].map((id) => ({
          name: guideEntity("deity", id).name,
          url: guideEntity("deity", id).href,
        }))}
        citations={citations}
      />

      <PageHero
        mark="chronos"
        tagline="Guide · Hesiod"
        title={guide.title}
        description="Who the Titans were, who the Olympians were, why they fought, and what happened to the losers."
        backgroundImage="/family-tree-hero.jpg"
        backgroundAlt="Celestial genealogy tree of the ancient pantheons"
        minHeight="min-h-[42vh]"
      />

      <div className="page-shell pb-20">
        <div className="mt-8 max-w-[68ch] space-y-4 font-body text-lg leading-relaxed text-foreground">
          <p>
            The Titans are the generation of gods born to{" "}
            <DeityLink id="gaia" /> (Earth) and <DeityLink id="uranus" /> (Sky),
            who ruled the cosmos before Zeus. The Olympians are the children of
            the Titans <DeityLink id="cronus" /> and <DeityLink id="rhea" />,
            and they won the throne in a ten-year war called the Titanomachy. In
            Hesiod the difference is generational: Titans and Olympians are both
            gods, and the Titans came first and lost (Theogony 133-138, 453-458,
            617-735).
          </p>
          <p>
            This guide follows{" "}
            <Link href="/sources/theogony" className={linkClass}>
              Hesiod&apos;s Theogony
            </Link>
            , the oldest full account, and notes where{" "}
            <Link href="/sources/library-apollodorus" className={linkClass}>
              Apollodorus&apos;s Bibliotheca
            </Link>{" "}
            and other writers differ. Line numbers refer to the Greek text.
          </p>
        </div>

        <GuideContents
          items={[
            { id: "titans", label: "The twelve Titans" },
            { id: "olympians", label: "The Olympians" },
            { id: "titanomachy", label: "The Titanomachy" },
            { id: "after", label: "After the war" },
            { id: "confusions", label: "Common confusions" },
            { id: "questions", label: "Questions" },
          ]}
        />

        <GuideSection
          id="titans"
          title="Who the Titans were"
          intro={
            <>
              Hesiod says Gaia bore six sons and six daughters to Ouranos and
              lists them as Oceanus, Coeus, Crius, Hyperion, Iapetus, Theia,
              Rhea, Themis, Mnemosyne, Phoebe, Tethys and, youngest and most
              terrible, <DeityLink id="cronus" /> (Theogony 133-138). Ouranos
              gave them the name Titans as a reproach (Theogony 207-210).
            </>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left">
              <caption className="sr-only">
                The twelve Titans in Hesiod&apos;s order, what each is known
                for, and the passage that says so
              </caption>
              <thead>
                <tr className="border-b border-border">
                  {["Titan", "What Hesiod tells us", "Passage"].map(
                    (heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="py-3 pr-4 font-serif text-base font-semibold text-foreground"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {TITAN_ROWS.map((row) => (
                  <tr
                    key={row.name}
                    className="border-b border-border/70 align-top font-body text-base"
                  >
                    <th
                      scope="row"
                      className="py-3 pr-4 font-serif text-lg font-normal"
                    >
                      {row.id ? <DeityLink id={row.id} /> : row.name}
                    </th>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {row.note}
                    </td>
                    <td className="py-3 text-sm text-muted-foreground">
                      {row.passage}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 max-w-[68ch] font-body text-muted-foreground">
            The atlas has entries for only three of the twelve, so the rest are
            plain text. Where the sources differ: Apollodorus names the same six
            sons but seven daughters, adding Dione (Bibliotheca 1.1.3). Hesiod
            has no Dione among the Titans.
          </p>
        </GuideSection>

        <GuideSection
          id="olympians"
          title="Who the Olympians were"
          intro={
            <>
              The Olympians are the next generation. Rhea bore Cronus six
              children: <DeityLink id="hestia" />, <DeityLink id="demeter" />,{" "}
              <DeityLink id="hera" />, <DeityLink id="hades" />,{" "}
              <DeityLink id="poseidon" /> and <DeityLink id="zeus" />, with Zeus
              the youngest (Theogony 453-458).
            </>
          }
        >
          <div className="max-w-[68ch] space-y-4 font-body text-lg leading-relaxed text-foreground">
            <p>
              Cronus had learned from Gaia and Ouranos that one of his own sons
              would overthrow him, so he swallowed each child as it was born
              (Theogony 459-467). Rhea hid the newborn Zeus on Crete and gave
              Cronus a stone wrapped in cloth instead (Theogony 468-491). Zeus
              grew up, made Cronus vomit up his siblings, and led them against
              the Titans (Theogony 492-500; Apollodorus, Bibliotheca 1.2.1).
            </p>
            <p>
              The name comes from <PlaceLink id="mount-olympus" />, where Zeus
              and his side lived. The fixed list of twelve Olympians is a later
              convention, and ancient lists differ on the twelfth seat. Hades,
              who rules the dead, is Zeus&apos;s brother but is usually left
              out. The{" "}
              <Link href="/guides/greek-gods-family-tree" className={linkClass}>
                Greek gods family tree guide
              </Link>{" "}
              sets out who belongs to which generation and how the lists vary.
            </p>
          </div>
        </GuideSection>

        <GuideSection
          id="titanomachy"
          title="The Titanomachy"
          intro={
            <>
              The war lasted ten years. The Olympians held{" "}
              <PlaceLink id="mount-olympus" /> and the Titans held{" "}
              <PlaceLink id="mount-othrys" />, and neither side could win until
              Zeus changed the balance (Theogony 617-653). Read the full
              narrative in{" "}
              <Link href="/stories/titanomachy" className={linkClass}>
                The Titanomachy
              </Link>
              .
            </>
          }
        >
          <ol className="max-w-[68ch] list-decimal space-y-4 pl-6 font-body text-lg leading-relaxed text-foreground">
            <li>
              Zeus frees allies from imprisonment. The Cyclopes and the three
              Hundred-Handers (Cottus, Briareos and Gyges) are kept bound
              beneath the earth (Theogony 139-153, 501-506). Zeus frees the
              Cyclopes, who give him thunder and the thunderbolt, and on
              Gaia&apos;s advice he frees the Hundred-Handers (Theogony 501-506,
              617-653).
            </li>
            <li>
              The Hundred-Handers turn the war. Each hurls three hundred
              boulders at once, which buries the Titans beneath the earth
              (Theogony 713-720).
            </li>
            <li>
              The Titans are bound in <PlaceLink id="tartarus" />, as far below
              the earth as the sky is above it, behind bronze gates, with the
              Hundred-Handers as their guards (Theogony 717-735; Apollodorus,
              Bibliotheca 1.2.1).
            </li>
          </ol>
          <p className="mt-4 max-w-[68ch] font-body text-muted-foreground">
            Apollodorus tells the same war with extra detail, such as Zeus
            killing the jailer Campe to release the Cyclopes and Hundred-Handers
            (Bibliotheca 1.2.1). The atlas&apos;s retelling combines the
            sources. Hesiod does not name which individual Titans fought on
            which day.
          </p>
        </GuideSection>

        <GuideSection
          id="after"
          title="What happened to the Titans after the war"
          intro="Not every Titan was imprisoned, and not every account leaves the prisoners there."
        >
          <ul className="max-w-[68ch] space-y-5 font-body text-lg leading-relaxed text-foreground">
            <li>
              <span className="font-serif text-xl">Imprisoned.</span> Hesiod
              places the defeated Titans in Tartarus (Theogony 717-735).
              Homer&apos;s Zeus names Iapetus and Cronus among those sitting at
              the farthest edge of earth and sea, away from the sun (Iliad
              8.478-481), and Hera swears an oath by the Titans who live below
              with Cronus (Iliad 14.274-279).
            </li>
            <li>
              <span className="font-serif text-xl">Honored by Zeus.</span>{" "}
              Hesiod tells how Zeus promised to keep the honors of any god who
              fought with him against the Titans (Theogony 392-396). The
              Titanesses Themis and Mnemosyne become his consorts and bear the
              Horai, the Moirai and the Muses (Theogony 901-917). Styx, an
              Oceanid and a daughter of Titans, is the first to come over to him
              (Theogony 383-403).
            </li>
            <li>
              <span className="font-serif text-xl">Punished apart.</span> Hesiod
              has Zeus assign <DeityLink id="atlas" /> to hold up the sky at the
              edge of the earth (Theogony 517-520). He gives no reason in these
              lines. He also has Zeus strike down Menoetius with a thunderbolt
              and bind <DeityLink id="prometheus" /> in chains, where an eagle
              eats his liver until Heracles kills the eagle with Zeus&apos;s
              consent (Theogony 514-516, 521-534).
            </li>
            <li>
              <span className="font-serif text-xl">Released.</span> Some poets
              end the story differently. Hesiod&apos;s Works and Days places
              Cronus as king in the Isles of the Blessed, though the text of
              those lines is disputed (Works and Days 169-173). Pindar says Zeus
              freed the Titans (Pythian 4, about line 291).
            </li>
          </ul>
        </GuideSection>

        <GuideSection
          id="confusions"
          title="Common confusions"
          intro="Most mix-ups come from modern books that use 'Titan' as a loose label."
        >
          <ul className="max-w-[68ch] space-y-5 font-body text-lg leading-relaxed text-foreground">
            <li>
              <span className="font-serif text-xl">
                <DeityLink id="prometheus" /> and <DeityLink id="atlas" />.
              </span>{" "}
              Both are sons of the Titan Iapetus and belong to the Titan
              generation, but Hesiod does not call them Titans himself (Theogony
              507-511). Aeschylus differs on Prometheus&apos;s parentage: in
              Prometheus Bound he is the son of Themis, whom the play identifies
              with Gaia, and he explains how he left the Titans to side with
              Zeus (Aeschylus, Prometheus Bound, his account to the Chorus).
              That makes him a Titan who switched sides, which Hesiod does not
              say.
            </li>
            <li>
              <span className="font-serif text-xl">
                <DeityLink id="helios" />, <DeityLink id="selene" /> and{" "}
                <DeityLink id="eos" />.
              </span>{" "}
              Hesiod makes them children of Hyperion and Theia, so they are
              grandchildren of Gaia and Ouranos, not Titans (Theogony 371-374).
            </li>
            <li>
              <span className="font-serif text-xl">Titans are not giants.</span>{" "}
              Titans are the older gods. The Giants are a separate group born
              from the blood of Ouranos and fought the Olympians in their own
              war (Theogony 183-187; Apollodorus, Bibliotheca 1.6.1-2).
            </li>
            <li>
              <span className="font-serif text-xl">
                Titan does not mean evil.
              </span>{" "}
              Hesiod&apos;s Titans include Themis, a lawgiving goddess who sits
              beside Zeus, and Mnemosyne, mother of the Muses. The Golden Age
              belongs to Cronus&apos;s reign (Works and Days 109-126).
            </li>
            <li>
              <span className="font-serif text-xl">Modern retellings.</span>{" "}
              Percy Jackson, Hades II and other modern works use the Titans as
              villains. See the{" "}
              <Link
                href="/guides/percy-jackson-titans-curse"
                className={linkClass}
              >
                Percy Jackson guide
              </Link>{" "}
              for what that series took from the sources and what it invented.
            </li>
          </ul>
        </GuideSection>

        <GuideSection id="questions" title="Questions readers ask">
          <GuideFaq questions={QUESTIONS} />
        </GuideSection>

        <GuideSection id="next" title="Keep exploring">
          <GuideReading slug={SLUG} />
          <GuideNextSteps
            links={[
              {
                href: "/stories/titanomachy",
                label: "The Titanomachy",
                note: "The ten-year war, retold with its sources.",
              },
              {
                href: "/stories/prometheus-fire",
                label: "Prometheus Steals Fire",
                note: "The Titan-generation rebel and his punishment.",
              },
              {
                href: "/guides/greek-gods-family-tree",
                label: "Greek gods family tree",
                note: "Who is whose parent, from Gaia to the Olympians.",
              },
              {
                href: "/sources/theogony",
                label: "Hesiod's Theogony",
                note: "The poem most of these lines come from.",
              },
              {
                href: "/pantheons/greek",
                label: "The Greek pantheon",
                note: "Every Greek deity in the atlas.",
              },
              {
                href: "/guides",
                label: "All guides",
                note: "Epics, novels and games, read against the myths.",
              },
            ]}
          />
        </GuideSection>
      </div>
    </>
  );
}
