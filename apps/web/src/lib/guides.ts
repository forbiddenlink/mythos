/**
 * Editorial guides: hub pages that gather catalog entries around a subject
 * readers are searching for (a novel, an epic, a game). Pure data with no
 * catalog imports, so the registry is safe to read from any component.
 *
 * `featured` lists the catalog entries a guide discusses; each of those
 * entries links back to the guide from its own page ("Featured in").
 */

export type GuideEntityKind =
  "deity" | "hero" | "creature" | "location" | "artifact";

export interface GuideSummary {
  slug: string;
  /** Page title (h1). */
  title: string;
  /** Short label for strips and "Featured in" boxes. */
  shortTitle: string;
  /** One sentence for cards, metadata and llms.txt. */
  description: string;
  featured: Partial<Record<GuideEntityKind, readonly string[]>>;
}

export const GUIDES: readonly GuideSummary[] = [
  {
    slug: "percy-jackson-titans-curse",
    title: "The Myths Behind Percy Jackson: The Titan's Curse",
    shortTitle: "Percy Jackson: The Titan's Curse",
    description:
      "Artemis and her Hunters, Atlas, the Nemean Lion, Ladon, the Hesperides, Mount Othrys and Kronos: what Rick Riordan took from ancient myth, and what he invented.",
    featured: {
      deity: [
        "artemis",
        "apollo",
        "atlas",
        "cronus",
        "zeus",
        "dionysus",
        "helios",
        "nyx",
      ],
      hero: ["heracles"],
      creature: ["nemean-lion", "ladon"],
      location: [
        "garden-of-hesperides",
        "mount-othrys",
        "mount-olympus",
        "nemea",
      ],
    },
  },
  {
    slug: "odyssey",
    title: "The Odyssey: A Guide to Homer's Epic",
    shortTitle: "Homer's Odyssey",
    description:
      "Odysseus's route from Troy to Ithaca, a book-by-book summary of Homer's poem, and the gods, monsters and mortals he meets, linked to their entries.",
    featured: {
      hero: ["odysseus", "penelope", "achilles", "helen", "agamemnon", "ajax"],
      deity: ["athena", "poseidon", "hermes", "helios", "zeus", "atlas"],
      creature: ["cyclops"],
      location: [
        "troy",
        "cicones-coast",
        "lotus-eaters-island",
        "cyclops-cave",
        "aeolus-island",
        "laestrygonians-harbor",
        "circe-island",
        "underworld",
        "sirens-strait",
        "scylla-charybdis",
        "thrinacia",
        "calypso-island",
        "phaeacia",
        "ithaca",
      ],
    },
  },
  {
    slug: "hades-ii",
    title: "Who's Who in Hades II: The Mythology Behind the Game",
    shortTitle: "Hades II mythology",
    description:
      "Melinoë, Hecate, Chronos and Cronus, Nemesis, Moros, Thanatos and Nyx: which Hades II characters come from ancient sources, and what the game invents.",
    featured: {
      deity: [
        "melinoe",
        "hecate",
        "cronus",
        "nemesis",
        "thanatos",
        "nyx",
        "hades",
        "persephone",
        "selene",
        "zeus",
        "hera",
        "poseidon",
        "demeter",
        "apollo",
        "aphrodite",
        "hephaestus",
        "hestia",
        "hermes",
        "artemis",
        "ares",
        "athena",
        "dionysus",
      ],
      hero: ["odysseus"],
      creature: ["cerberus"],
      location: ["underworld", "tartarus", "river-styx"],
    },
  },
  {
    slug: "greek-gods-family-tree",
    title: "Greek Gods Family Tree (Simple Version)",
    shortTitle: "Greek gods family tree",
    description:
      "Who is whose parent among the primordials, Titans and 12 Olympians, as plain lists with the Hesiod lines behind each link, the Hestia and Dionysus seat, and the Aphrodite and Hephaestus variants.",
    featured: {
      deity: [
        "gaia",
        "uranus",
        "nyx",
        "cronus",
        "rhea",
        "zeus",
        "hera",
        "poseidon",
        "hades",
        "demeter",
        "hestia",
        "athena",
        "apollo",
        "artemis",
        "ares",
        "aphrodite",
        "hephaestus",
        "hermes",
        "dionysus",
        "persephone",
        "asclepius",
        "atlas",
        "dioscuri",
        "eos",
        "helios",
        "melinoe",
        "nemesis",
        "perseus",
        "plutus",
        "prometheus",
        "selene",
        "tethys",
        "thanatos",
      ],
    },
  },
  {
    slug: "greek-roman-gods-chart",
    title: "Greek and Roman Gods: Name Chart and Real Differences",
    shortTitle: "Greek and Roman gods chart",
    description:
      "Every Greek god and its Roman counterpart in one table, with the domains they share, what Rome changed, and a link to each head-to-head comparison.",
    featured: {
      deity: [
        "jupiter",
        "juno",
        "neptune",
        "mars",
        "venus",
        "minerva",
        "apollo-roman",
        "apollo",
        "diana",
        "mercury",
        "bacchus",
        "vulcan",
        "ceres",
        "vesta",
        "janus",
        "zeus",
        "hera",
        "poseidon",
        "ares",
        "aphrodite",
        "athena",
        "artemis",
        "hermes",
        "dionysus",
        "hephaestus",
        "demeter",
        "hestia",
        "asclepius",
        "cronus",
        "eos",
        "gaia",
        "hades",
        "helios",
        "nyx",
        "persephone",
        "selene",
        "thanatos",
      ],
    },
  },
  {
    slug: "valhalla-vs-folkvangr",
    title: "Valhalla vs Folkvangr: Who Goes Where",
    shortTitle: "Valhalla vs Folkvangr",
    description:
      "Odin's hall, Freyja's field and Hel's realm: who the Norse sources send to each, quoted from the Poetic Edda and the Prose Edda, and what they leave unsaid.",
    featured: {
      deity: ["odin", "freyja", "hel"],
      location: ["asgard", "helheim"],
    },
  },
  {
    slug: "gods-vs-titans",
    title: "Gods vs Titans: What Is the Difference?",
    shortTitle: "Gods vs Titans",
    description:
      "In Hesiod the Titans are the gods of the generation before Zeus, born of Gaia and Ouranos and overthrown by their own children: the twelve Titans, the Olympians, the Titanomachy and what became of the losers.",
    featured: {
      deity: [
        "gaia",
        "uranus",
        "cronus",
        "rhea",
        "tethys",
        "atlas",
        "prometheus",
        "helios",
        "selene",
        "eos",
        "zeus",
        "hera",
        "poseidon",
        "hades",
        "hestia",
        "demeter",
      ],
      location: ["tartarus", "mount-othrys", "mount-olympus"],
    },
  },
];

export function getGuide(slug: string): GuideSummary | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}

/** Guides that discuss a given catalog entry, for its "Featured in" box. */
export function guidesFeaturing(
  kind: GuideEntityKind,
  id: string,
): GuideSummary[] {
  return GUIDES.filter((guide) => guide.featured[kind]?.includes(id));
}
