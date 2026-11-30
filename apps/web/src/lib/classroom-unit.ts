/**
 * Content for the printable "Greek vs Norse mythology" classroom unit
 * (/teachers/greek-vs-norse). Every claim here is one a teacher can check in
 * Hesiod's Theogony, the Homeric Hymn to Hermes or Snorri Sturluson's Prose
 * Edda (Gylfaginning). Names and links resolve against the site's catalog.
 */

export const UNIT_PATH = "/teachers/greek-vs-norse";

/** Catalog ids this unit links to; a test checks each one exists. */
export const UNIT_ENTITIES = {
  deities: ["zeus", "hermes", "odin", "loki"],
  stories: ["titanomachy", "ragnarok", "creation-myth-norse"],
  locations: ["mount-olympus", "asgard"],
  pantheons: ["greek-pantheon", "norse-pantheon"],
  sources: ["theogony", "homeric-hymns", "prose-edda"],
} as const;

export const LEARNING_GOALS = [
  "Retell how the world begins in a Greek source and in a Norse source.",
  "Compare the two traditions on creation, the gods, where they live, how the world ends and the trickster.",
  "Tell a primary source from a later retelling, and say when and where each was written down.",
  "Support a comparison with a detail from the reading.",
] as const;

export interface ComparisonRow {
  readonly topic: string;
  readonly greek: string;
  readonly norse: string;
}

export const COMPARISON: readonly ComparisonRow[] = [
  {
    topic: "Creation story",
    greek:
      "Hesiod's Theogony begins with Chaos. Gaia (Earth) comes next, then Tartarus and Eros. Gaia bears Uranus (Sky), and the Titans are their children.",
    norse:
      "The Prose Edda begins with the empty gap Ginnungagap, between fiery Muspelheim and icy Niflheim. Where they meet, the giant Ymir forms. Odin and his brothers Vili and Ve kill Ymir and make the world from his body.",
  },
  {
    topic: "Pantheon",
    greek:
      "The Olympians, led by Zeus, who won power from the Titans after a ten-year war.",
    norse:
      "Two groups of gods, the Aesir and the Vanir. Odin is chief of the Aesir.",
  },
  {
    topic: "Home of the gods",
    greek:
      "Mount Olympus, a real mountain in northern Greece that Hesiod and Homer made the gods' home.",
    norse:
      "Asgard, one of the Nine Worlds, joined to Midgard (the human world) by the rainbow bridge Bifrost.",
  },
  {
    topic: "End of the world",
    greek:
      "No standard Greek myth foretells the end of the world. Hesiod's Works and Days describes a decline through ages of gold, silver, bronze, heroes and iron, not a final battle.",
    norse:
      "Ragnarok. After a long winter called Fimbulvetr, Fenrir breaks free, the Midgard Serpent rises, and gods and giants fight. Many gods die, including Odin. The Prose Edda says a new earth then rises from the sea.",
  },
  {
    topic: "Trickster figure",
    greek:
      "Hermes. In the Homeric Hymn to Hermes, he steals Apollo's cattle on the day he is born. (Prometheus, who tricks Zeus over the sacrifice in Hesiod, is also a trickster.)",
    norse:
      "Loki, a shape-shifter who sometimes helps the gods and sometimes harms them. He is the father of Fenrir, the Midgard Serpent and Hel.",
  },
];

export interface Passage {
  readonly id: string;
  readonly title: string;
  readonly source: string;
  readonly paragraphs: readonly string[];
}

export const PASSAGES: readonly Passage[] = [
  {
    id: "passage-a",
    title: "Passage A: From Chaos to Olympus",
    source:
      "Retold from Hesiod, Theogony (written about 700 BCE). Original text, not a quotation.",
    paragraphs: [
      "The Greek poet Hesiod says that first of all there was Chaos, an empty gap. After Chaos came Gaia, the Earth, and with her came dark Tartarus deep below and Eros, the force that draws things together.",
      "Gaia gave birth to Uranus, the Sky. Together they had many children, including the Titans. One Titan, Cronus, seized power from his father and became ruler of the gods.",
      "Cronus did not keep his throne. His son Zeus, with his brothers and sisters, fought the Titans for ten years. Zeus won, and the other gods asked him to rule. The victors made their home on Mount Olympus, and Zeus shared out the gods' honors among them.",
    ],
  },
  {
    id: "passage-b",
    title: "Passage B: From Ice and Fire to Ragnarok",
    source:
      "Retold from Snorri Sturluson, Prose Edda, Gylfaginning (written in Iceland about 1220 CE). Original text, not a quotation.",
    paragraphs: [
      "The Icelandic writer Snorri Sturluson says that before there was an earth, there was only Ginnungagap, a great empty gap. To its north lay Niflheim, a land of ice. To its south lay Muspelheim, a land of fire. Where the frost met the heat, it melted, and the giant Ymir took shape.",
      "Odin and his brothers Vili and Ve killed Ymir. From his body they made the world: his flesh became the earth, his blood the sea, and his skull the sky. The gods built their home, Asgard, and a rainbow bridge called Bifrost joined it to Midgard, the world of humans.",
      "Snorri also tells of Ragnarok, the end of the world. First comes Fimbulvetr, three winters in a row with no summer between. Then the wolf Fenrir breaks loose and the gods ride out to fight. Odin is killed by Fenrir. In Snorri's account, a new green earth rises from the sea afterward.",
    ],
  },
];

export type QuestionKind = "choice" | "short";

export interface Question {
  readonly number: number;
  readonly kind: QuestionKind;
  readonly prompt: string;
  readonly options?: readonly string[];
  /** Printed in the answer key. */
  readonly answer: string;
}

export const QUESTIONS: readonly Question[] = [
  {
    number: 1,
    kind: "choice",
    prompt: "In Passage A, what does Hesiod say came first?",
    options: ["Zeus", "Chaos", "Gaia", "Mount Olympus"],
    answer: "B. Chaos. Hesiod says Gaia, the Earth, came after.",
  },
  {
    number: 2,
    kind: "choice",
    prompt: "How long did Zeus and his siblings fight the Titans?",
    options: ["One year", "Three years", "Ten years", "Nine days"],
    answer: "C. Ten years.",
  },
  {
    number: 3,
    kind: "choice",
    prompt: "Where do the Greek gods make their home?",
    options: ["Asgard", "Mount Olympus", "Niflheim", "Midgard"],
    answer: "B. Mount Olympus.",
  },
  {
    number: 4,
    kind: "choice",
    prompt: "In Passage B, which two lands meet to begin the creation of Ymir?",
    options: [
      "Asgard and Midgard",
      "Olympus and Tartarus",
      "Niflheim (ice) and Muspelheim (fire)",
      "Chaos and Gaia",
    ],
    answer: "C. Niflheim (ice) and Muspelheim (fire).",
  },
  {
    number: 5,
    kind: "choice",
    prompt: "What do Odin, Vili and Ve make from Ymir's skull?",
    options: ["The sea", "The earth", "The mountains", "The sky"],
    answer: "D. The sky. His flesh became the earth and his blood the sea.",
  },
  {
    number: 6,
    kind: "short",
    prompt:
      "What is the name of the rainbow bridge that joins Asgard to Midgard?",
    answer: "Bifrost.",
  },
  {
    number: 7,
    kind: "short",
    prompt:
      "Which of the two traditions has a well-known story of the end of the world? Name the event.",
    answer:
      "The Norse tradition. The event is Ragnarok. (No standard Greek myth foretells the end of the world.)",
  },
  {
    number: 8,
    kind: "short",
    prompt:
      "Name the author and the approximate date of each source you read: Passage A and Passage B.",
    answer:
      "Passage A: Hesiod, about 700 BCE (Theogony). Passage B: Snorri Sturluson, about 1220 CE (Prose Edda).",
  },
  {
    number: 9,
    kind: "short",
    prompt:
      "Name one trickster from each tradition and one thing each is known for.",
    answer:
      "Greek: Hermes, who stole Apollo's cattle on the day he was born (or Prometheus, who tricked Zeus over the sacrifice). Norse: Loki, a shape-shifter who fathered Fenrir, the Midgard Serpent and Hel. Accept any other supported detail.",
  },
  {
    number: 10,
    kind: "short",
    prompt:
      "Write three sentences comparing the two creation stories. Give one way they are alike and one way they are different, with a detail from each passage.",
    answer:
      "Sample answer. Alike: both begin with an empty gap (Chaos, Ginnungagap), and in both a younger power replaces an older one (Zeus beats the Titans, Odin and his brothers kill Ymir). Different: the Greek story is told as a line of births from Gaia and Uranus, while the Norse story has the world made from the body of a slain giant. Accept any comparison supported by the passages.",
  },
];

export const SOURCE_NOTES = [
  "Hesiod, Theogony (c. 700 BCE): Chaos and Gaia, lines 116 to 133; the ten-year war with the Titans, around line 636.",
  "Hesiod, Works and Days: the five ages of humanity.",
  "Homeric Hymn to Hermes (the infant Hermes and Apollo's cattle).",
  "Snorri Sturluson, Prose Edda, Gylfaginning (c. 1220 CE): Ginnungagap and Ymir (about chapters 4 to 8), Bifrost (about chapter 13), Loki and his children (about chapters 33 and 34), Ragnarok (about chapters 51 to 53). Chapter numbers vary by edition.",
] as const;
