/**
 * Content for the printable "Egyptian mythology" classroom unit
 * (/teachers/egyptian-gods-afterlife). Every claim here is one a teacher can
 * check in the Pyramid Texts, the Coffin Texts, Book of the Dead spell 125,
 * Plutarch's On Isis and Osiris or Herodotus, Histories book 2. Names and
 * links resolve against the site's catalog. Shared shapes come from the
 * Greek vs Norse unit.
 */
import type { Passage, Question } from "@/lib/classroom-unit";

export const EGYPTIAN_UNIT_PATH = "/teachers/egyptian-gods-afterlife";

/** Catalog ids this unit links to; a test checks each one exists. */
export const EGYPTIAN_UNIT_ENTITIES = {
  deities: ["ra", "osiris", "isis", "set", "horus", "anubis", "maat", "thoth"],
  stories: ["osiris-myth", "weighing-heart", "creation-heliopolis"],
  locations: ["duat", "hall-of-maat", "field-of-reeds"],
  pantheons: ["egyptian-pantheon"],
  sources: [
    "pyramid-texts",
    "coffin-texts",
    "book-of-the-dead",
    "plutarch-isis-osiris",
  ],
} as const;

export const EGYPTIAN_OBJECTIVE =
  "Students retell the Osiris story and the weighing of the heart, and say which ancient writer supports each part.";

export const EGYPTIAN_LEARNING_GOALS = [
  "Retell the story of Osiris, Isis, Set and Horus, and say which writer tells each part.",
  "Describe the weighing of the heart and name the roles of Anubis, Thoth and Ma'at in it.",
  "Tell an Egyptian source from an outsider's account, and say when each was written.",
  "Explain why a late Greek account of Osiris needs careful handling next to the Egyptian texts.",
] as const;

export interface SourceRow {
  readonly source: string;
  readonly when: string;
  readonly author: string;
  readonly gives: string;
}

export const SOURCE_TABLE: readonly SourceRow[] = [
  {
    source: "Pyramid Texts",
    when: "About 2400 to 2300 BCE",
    author: "Egyptian priests, for the pyramids of kings",
    gives:
      "Spells for a dead king. They name Osiris, Isis, Nephthys and Set, and Atum and the gods of Heliopolis. They allude to Osiris's death but give no connected story.",
  },
  {
    source: "Coffin Texts",
    when: "About 2100 to 1650 BCE",
    author: "Egyptian priests, for coffins of officials as well as kings",
    gives:
      "Afterlife spells for more people than the Pyramid Texts reached. They include Atum's making of Shu and Tefnut.",
  },
  {
    source: "Book of the Dead",
    when: "About 1550 to 50 BCE",
    author: "Egyptian scribes, for papyrus scrolls buried with individuals",
    gives:
      "Spells for the journey after death. Spell 125 is set in the hall where Osiris judges the dead. Illustrated scrolls show the heart on a scale.",
  },
  {
    source: "Herodotus, Histories, book 2",
    when: "Mid 400s BCE",
    author: "A Greek traveler and writer, an outsider",
    gives:
      "A visitor's report on Egyptian religion. He matches Egyptian gods to Greek ones, for example Osiris to Dionysus.",
  },
  {
    source: "Plutarch, On Isis and Osiris",
    when: "About 100 CE",
    author: "A Greek writer, more than 2,000 years after the Pyramid Texts",
    gives:
      "The fullest connected ancient telling of the Osiris story. He uses Greek names, such as Typhon for Set, and adds his own philosophical readings.",
  },
];

export const EGYPTIAN_PASSAGES: readonly Passage[] = [
  {
    id: "passage-a",
    title: "Passage A: The Murder and Return of Osiris",
    source:
      "Retold mainly from Plutarch, On Isis and Osiris (written in Greek about 100 CE), with notes on the Pyramid Texts. Original text, not a quotation.",
    paragraphs: [
      "Plutarch, a Greek writer, tells of Osiris as a king of Egypt who taught people to farm and gave them laws. His sister and wife was Isis. His brother Set, whom Plutarch calls by the Greek name Typhon, plotted against him.",
      "At a banquet, Set offered a finely made chest to whoever fitted it exactly. It had been built to Osiris's measurements. When Osiris lay down in it, Set and his helpers sealed the lid and set the chest afloat on the Nile. The current carried it to Byblos, a port on the coast of what is now Lebanon, and Isis searched until she found it.",
      "Set then cut the body into pieces. Plutarch says there were fourteen, and Isis searched the land for them. Horus, the son of Isis, grows up to fight Set in revenge for his father.",
      "Plutarch wrote this about 2,400 years after the Pyramid Texts were carved. Those texts already name Osiris, Isis, Nephthys and Set, and they treat Osiris as a god of the dead. They only allude to his death. The connected story of the chest comes from the Greek writer.",
    ],
  },
  {
    id: "passage-b",
    title: "Passage B: Judgment in the Hall of Ma'at",
    source:
      "Retold from Book of the Dead spell 125 and illustrated scrolls such as the Papyrus of Ani (about 1250 BCE). Original text, not a quotation.",
    paragraphs: [
      "Egyptians hoped that after death they would reach the hall where Osiris judged the dead. Spell 125 of the Book of the Dead tells the dead person what to say there. The dead person speaks to 42 judges and declares, one by one, wrongs they have not done. Modern readers call this the Negative Confession.",
      "Illustrated scrolls such as the Papyrus of Ani show a scale. The heart of the dead person sits on one pan. The feather of Ma'at, a sign of truth and order, sits on the other. Anubis tends the scale, and Thoth, the god of writing, records the result.",
      "In the pictures, a heart that does not balance is eaten by Ammit, a creature that is part crocodile, part lion and part hippopotamus. A person who passes goes on to Osiris. Other spells describe a green and peaceful land called the Field of Reeds. These texts were written as guides and hopes for the dead, so read them as what Egyptians believed, not as a record of a test.",
    ],
  },
];

export interface ActivityClaim {
  readonly claim: string;
  readonly answer: string;
}

/** The "source detective" activity: students name the source and its date. */
export const ACTIVITY_CLAIMS: readonly ActivityClaim[] = [
  {
    claim: "Osiris's chest drifts to Byblos.",
    answer:
      "Plutarch, On Isis and Osiris, about 100 CE. A Greek writer, so an outsider's account.",
  },
  {
    claim: "The dead person speaks to 42 judges.",
    answer:
      "Book of the Dead, spell 125, about 1550 to 50 BCE. An Egyptian text.",
  },
  {
    claim: "Thoth records the result of the weighing.",
    answer:
      "Illustrated Book of the Dead scrolls such as the Papyrus of Ani, about 1250 BCE. An Egyptian source.",
  },
  {
    claim: "Set is called Typhon.",
    answer: "Plutarch, about 100 CE. Typhon is the Greek name he uses for Set.",
  },
];

export const EGYPTIAN_QUESTIONS: readonly Question[] = [
  {
    number: 1,
    kind: "choice",
    prompt: "In Passage A, who is the sister and wife of Osiris?",
    options: ["Nephthys", "Isis", "Ma'at", "Hathor"],
    answer: "B. Isis. Nephthys is her sister.",
  },
  {
    number: 2,
    kind: "choice",
    prompt: "Where does the chest with Osiris drift to in Plutarch's account?",
    options: ["Memphis", "Giza", "Byblos", "Heliopolis"],
    answer: "C. Byblos, a port on the coast of what is now Lebanon.",
  },
  {
    number: 3,
    kind: "choice",
    prompt:
      "How many judges does the dead person speak to in Book of the Dead spell 125?",
    options: ["7", "12", "42", "72"],
    answer: "C. 42.",
  },
  {
    number: 4,
    kind: "choice",
    prompt: "In the weighing scene, what is the heart weighed against?",
    options: [
      "A golden crown",
      "The feather of Ma'at",
      "A stone from the Nile",
      "The sun disk of Ra",
    ],
    answer: "B. The feather of Ma'at.",
  },
  {
    number: 5,
    kind: "choice",
    prompt: "Which god records the result of the weighing?",
    options: ["Anubis", "Horus", "Thoth", "Set"],
    answer: "C. Thoth. Anubis tends the scale.",
  },
  {
    number: 6,
    kind: "short",
    prompt:
      "Plutarch was a Greek writer. Give one reason to use his account of Osiris with care.",
    answer:
      "Accept any one: he wrote about 100 CE, more than 2,000 years after the Pyramid Texts; he was an outsider to Egyptian religion; he uses Greek names such as Typhon for Set; he adds his own philosophical readings.",
  },
  {
    number: 7,
    kind: "short",
    prompt:
      "Name one Egyptian text that mentions Osiris and say roughly when it was written.",
    answer:
      "Any one: Pyramid Texts (about 2400 to 2300 BCE), Coffin Texts (about 2100 to 1650 BCE) or Book of the Dead (about 1550 to 50 BCE).",
  },
  {
    number: 8,
    kind: "short",
    prompt:
      "Which source gives the fullest connected story of Osiris's murder, and which source only alludes to it? Name one of each.",
    answer:
      "Plutarch, On Isis and Osiris, gives the fullest connected story. The Pyramid Texts only allude to Osiris's death.",
  },
  {
    number: 9,
    kind: "short",
    prompt:
      "Describe the part that Anubis, Thoth and Ma'at each play in the weighing of the heart.",
    answer:
      "Anubis tends the scale. Thoth records the result. Ma'at is truth and order, and her feather is what the heart is weighed against.",
  },
  {
    number: 10,
    kind: "short",
    prompt:
      "Herodotus matched Osiris to the Greek god Dionysus. Write three sentences on why an outsider's account can differ from an Egyptian one. Use one detail from Passage A or from the source table.",
    answer:
      "Sample answer. An outsider may not know the local meaning of a god, so he matches it to something he knows. Herodotus matched Osiris to Dionysus, and Plutarch called Set by the Greek name Typhon. Both wrote in Greek for Greek readers, so their accounts need checking against the Egyptian texts. Accept any answer supported by the readings or the table.",
  },
];

export const DISCUSSION_QUESTIONS = [
  "Spell 125 asks the dead person to say what they have not done. What does it show about what the Egyptians valued?",
  "The Pyramid Texts, Coffin Texts and Book of the Dead were written for tombs. How does that change the way you read them?",
  "A historian has the Pyramid Texts and Plutarch. How should the historian weigh one against the other?",
  "Pick one detail from Passage B and explain it to a classmate who has never read about Egyptian religion.",
] as const;

export interface PlanStep {
  readonly minutes: number;
  readonly step: string;
  readonly detail: string;
}

/** The minutes add up to 45; a test checks it. */
export const LESSON_PLAN: readonly PlanStep[] = [
  {
    minutes: 5,
    step: "Hook",
    detail:
      "Show the weighing scene from the weighing of the heart story page. Ask what students think is being judged and who is watching.",
  },
  {
    minutes: 10,
    step: "Read Passage A",
    detail:
      "Read it aloud. Students underline each name. Point to the source table: Plutarch is the latest writer in it.",
  },
  {
    minutes: 10,
    step: "Read Passage B",
    detail:
      "Read it aloud. Students circle the three roles in the weighing (Anubis, Thoth, Ma'at).",
  },
  {
    minutes: 10,
    step: "Source detective",
    detail:
      "In pairs, students complete the activity table: for each claim, name the source and say whether it is Egyptian or Greek.",
  },
  {
    minutes: 8,
    step: "Questions 1 to 5",
    detail:
      "Students answer alone, then check with a partner. Use one discussion question to close the gap.",
  },
  {
    minutes: 2,
    step: "Exit ticket",
    detail:
      "Students write one sentence: which source would you trust for the Osiris story, and why? Set Questions 6 to 10 as homework.",
  },
];

export const EGYPTIAN_SOURCE_NOTES = [
  "Pyramid Texts (about 2400 to 2300 BCE): carved in royal pyramids. They name Osiris, Isis, Nephthys, Set and the gods of Heliopolis, and allude to Osiris's death without a connected story.",
  "Coffin Texts (about 2100 to 1650 BCE): Middle Kingdom spells painted on coffins; they include Atum's creation of Shu and Tefnut.",
  "Book of the Dead, spell 125 (about 1550 to 50 BCE): the judgment hall, with 42 declarations. The Papyrus of Ani (about 1250 BCE) shows the weighing, Anubis, Thoth and Ammit.",
  "Plutarch, On Isis and Osiris (about 100 CE): the chest, Byblos and fourteen pieces, about chapters 12 to 19. Plutarch is a late Greek account that uses Greek names. Chapter numbers vary by edition.",
  "Herodotus, Histories, book 2 (mid 400s BCE): an outsider's report on Egyptian religion, matching Osiris to Dionysus (about section 42).",
  "The site's story pages retell the Osiris myth as one continuous narrative that combines sources. This unit separates them on purpose.",
] as const;
