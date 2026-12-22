/**
 * Places asked in the Myth Map game. Names, traditions and coordinates come
 * from the catalog; only places it marks "physical" are used, because a guess
 * can only be scored against a real location. Clues restate the catalog entry
 * without saying where the place is.
 */
import locationsJson from "@/data/locations.json";
import { getPantheonShortNames } from "@/lib/data/catalog";
import type { MythMapPlace } from "@/lib/myth-map";

/** Catalog id: [clue, where it is today]. */
export const MYTH_MAP_CLUES: Readonly<
  Record<string, readonly [clue: string, region: string]>
> = {
  "mount-olympus": [
    "Zeus and his family feast and hold council on this peak above the clouds.",
    "Northern Greece",
  ],
  delphi: [
    "Apollo's oracle spoke here, at what its visitors called the centre of the world.",
    "Central Greece",
  ],
  olympia: [
    "Athletes competed in honour of Zeus at this sanctuary, home of his colossal statue.",
    "The western Peloponnese, Greece",
  ],
  thebes: [
    "Oedipus ruled this city, and seven champions later marched against it.",
    "Central Greece",
  ],
  colchis: [
    "A sleepless dragon guarded the Golden Fleece in this kingdom at the edge of the known world.",
    "Western Georgia, by the Black Sea",
  ],
  crete: [
    "King Minos kept the Minotaur in the Labyrinth on this island.",
    "The southern edge of the Aegean Sea",
  ],
  ithaca: [
    "Odysseus took twenty years to get home to this island.",
    "The Ionian Sea, west of mainland Greece",
  ],
  sparta: [
    "Helen left Menelaus and this warrior city, and a war followed.",
    "The southern Peloponnese, Greece",
  ],
  troy: [
    "After ten years of siege, a wooden horse brought down this walled city.",
    "Northwestern Türkiye",
  ],
  delos: [
    "Leto found refuge on this small island and gave birth to Apollo and Artemis.",
    "The Cyclades, in the Aegean Sea",
  ],
  lemnos: [
    "Hephaestus landed on this island when he was thrown from Olympus, and set up his forge.",
    "The northern Aegean Sea",
  ],
  naxos: [
    "Theseus abandoned Ariadne on this island, where Dionysus found and married her.",
    "The Cyclades, in the Aegean Sea",
  ],
  "cape-sounion": [
    "In one telling, Aegeus saw black sails from this headland and leapt to his death.",
    "The southern tip of Attica, Greece",
  ],
  nemea: [
    "In his first labour, Heracles strangled a lion whose hide no weapon could pierce.",
    "The northeastern Peloponnese, Greece",
  ],
  lerna: [
    "Heracles and Iolaus burned each neck of the many-headed Hydra in this marsh.",
    "The eastern Peloponnese, Greece",
  ],
  themiscyra: [
    "Heracles came to this Amazon city for the war-belt of Queen Hippolyta.",
    "The Black Sea coast of Türkiye",
  ],
  samothrace: [
    "The Argonauts stopped at this island to be initiated into rites that promised safety at sea.",
    "The northern Aegean Sea",
  ],
  "giza-plateau": [
    "Three kings built pyramids here in the hope of rising to the stars and the sun.",
    "Northern Egypt, beside Cairo",
  ],
  karnak: [
    "Amun was worshipped in this vast complex of temples, chapels and pylons.",
    "Southern Egypt, on the Nile",
  ],
  heliopolis: [
    "The Ennead, nine creator gods, belonged to this city of the sun god Ra.",
    "Northern Egypt, near Cairo",
  ],
  abydos: [
    "Pharaohs built empty tombs here to be near Osiris, god of the dead.",
    "Upper Egypt, near the Nile",
  ],
  "lake-nemi": [
    "Diana's priest at this lake won his office by killing the priest before him.",
    "The hills southeast of Rome, Italy",
  ],
  "lake-avernus": [
    "The Sibyl led Aeneas down to the dead through a cave beside this crater lake.",
    "The coast near Naples, Italy",
  ],
  "palatine-hill": [
    "A she-wolf nursed Romulus and Remus in a cave at the foot of this hill.",
    "Central Italy",
  ],
  "mount-kailash": [
    "Pilgrims of several faiths walk around this peak, the abode of Shiva and Parvati.",
    "Western Tibet",
  ],
  varanasi: [
    "This city sacred to Shiva is among the oldest continuously inhabited in the world.",
    "Northern India, on the Ganges",
  ],
  "ise-grand-shrine": [
    "The shrine of the sun goddess Amaterasu is ritually rebuilt every 20 years.",
    "The Pacific side of central Honshu, Japan",
  ],
  "izumo-taisha": [
    "This ancient shrine belongs to Okuninushi, lord of the unseen world.",
    "The Sea of Japan coast of western Honshu",
  ],
  "mount-fuji": [
    "Kami dwell on this sacred mountain, a source of immortality.",
    "Central Honshu, Japan",
  ],
  newgrange: [
    "The Dagda, and later Aengus, lived in this tomb tied to the winter solstice.",
    "Eastern Ireland",
  ],
  tara: [
    "A stone here was said to cry out under the rightful high king.",
    "Eastern Ireland",
  ],
  "emain-macha": [
    "Macha, forced to race while pregnant, cursed the men of this royal seat.",
    "The north of Ireland",
  ],
  rathcroghan: [
    "Queen Medb held court here, beside a cave said to open on the otherworld.",
    "The west of Ireland",
  ],
  "aquae-sulis": [
    "Worshippers dropped curse tablets into this hot spring and asked Sulis to punish thieves.",
    "Southwest England",
  ],
  tenochtitlan: [
    "An eagle on a cactus, the sign of Huitzilopochtli, showed the Mexica where to build.",
    "Central Mexico",
  ],
  teotihuacan: [
    "Nanahuatzin threw himself into the fire here and became the Fifth Sun.",
    "Central Mexico",
  ],
  "flaming-mountains": [
    "Sun Wukong kicked over a furnace in Heaven, and these mountains have burned since.",
    "Xinjiang, northwestern China",
  ],
  babylon: [
    "Marduk's great city had a name meaning 'Gate of the Gods'.",
    "Central Iraq",
  ],
  uruk: [
    "Gilgamesh was said to have built the walls of this city, which he shared with Inanna.",
    "Southern Iraq",
  ],
  nippur: [
    "Enlil's temple in this holy city gave kings their divine approval.",
    "Central Iraq",
  ],
  eridu: [
    "In Sumerian tradition kingship first came down to this city, home to Enki's temple over the freshwater deep.",
    "Southern Iraq",
  ],
  "chichen-itza": [
    "Around each equinox, a serpent of shadow descends the pyramid of Kukulkan.",
    "The Yucatán Peninsula, Mexico",
  ],
  palenque: [
    "Pakal's dynasty carved royal myth into the temples of this Maya city.",
    "Southern Mexico",
  ],
  kilauea: [
    "Pele lives in this volcano and makes new land with its eruptions.",
    "The island of Hawaiʻi",
  ],
  haleakala: [
    "A demigod snared the sun from this summit and beat it until it crossed the sky more slowly.",
    "The island of Maui, Hawaiʻi",
  ],
  "te-reinga": [
    "Spirits of the dead climb down the roots of an ancient tree here and leave for Hawaiki.",
    "The northern tip of New Zealand",
  ],
  rangiatea: [
    "Voyaging canoes left the marae of Taputapuatea on this island to settle distant lands.",
    "The Society Islands, French Polynesia",
  ],
  "ile-ife": [
    "An orisha climbed down a chain from heaven here and made land on the primordial waters.",
    "Southwestern Nigeria",
  ],
  oyo: [
    "Shango ruled this city as its king before he was worshipped as an orisha.",
    "Southwestern Nigeria",
  ],
  arkona: [
    "Svantevit's temple stood on this cape until the Danes destroyed it in 1168.",
    "The Baltic coast of Germany",
  ],
  "starokyivska-hill": [
    "Prince Vladimir raised six idols on this hill in 980 and pulled them down eight years later.",
    "Kyiv, Ukraine",
  ],
  peryn: [
    "Perun's idol was thrown into the river beside this open-air sanctuary in 989.",
    "Northwestern Russia, near Novgorod",
  ],
  "onondaga-lake": [
    "The Peacemaker and Hiawatha united the warring nations here and planted the Great Tree of Peace.",
    "Upstate New York",
  ],
  "haida-gwaii": [
    "Raven found the first people in a clamshell on a beach of these islands.",
    "The Pacific coast of Canada",
  ],
  hattusa: [
    "Most of the Hittite myths known today come from clay tablets found in this capital.",
    "Central Türkiye",
  ],
  nerik: [
    "The story of the serpent Illuyanka was recited in this Storm-god's city at the Purulli festival.",
    "Northern Türkiye",
  ],
  ugarit: [
    "Clay tablets from this port preserve the Baal Cycle.",
    "The Mediterranean coast of Syria",
  ],
  "cumberland-sound": [
    "Franz Boas recorded the story of Sedna and her father Anguta at this inlet in the 1880s.",
    "Baffin Island, Nunavut, Canada",
  ],
  "tikigaq-point-hope": [
    "In the community's tradition, Raven Man harpooned a sea creature whose body became this land.",
    "Northwestern Alaska",
  ],
  uluru: [
    "Ancestral beings of the Aṉangu, among them Kuniya and the Liru, shaped this great rock.",
    "The Northern Territory, Australia",
  ],
  "brewarrina-fish-traps": [
    "The creation being Baiame revealed the design of these stone fish traps.",
    "New South Wales, Australia",
  ],
  "isla-del-sol": [
    "Inca pilgrims came to a sacred rock on this island, where the Sun first rose.",
    "Lake Titicaca, Bolivia",
  ],
  "pachacamac-sanctuary": [
    "People consulted the oracle at this sanctuary for over a thousand years.",
    "The coast of Peru, near Lima",
  ],
  huanacauri: [
    "Ayar Uchu turned to stone on this hill, one of the holiest huacas of the Inca capital.",
    "The Andes near Cusco, Peru",
  ],
  "mount-damavand": [
    "The tyrant Zahhak lies chained in a cave inside this volcano.",
    "Northern Iran, near Tehran",
  ],
  persepolis: [
    "Alexander burned this ceremonial capital, later called the Throne of Jamshid.",
    "Southern Iran",
  ],
  "takht-e-soleyman": [
    "The great fire of warriors and kings burned in this sanctuary around a crater lake.",
    "Northwestern Iran",
  ],
  najeong: [
    "A white horse knelt by this well beside an egg that held the first king of Silla.",
    "Gyeongju, in southeastern South Korea",
  ],
  chamseongdan: [
    "Dangun is said to have built this mountaintop altar to make offerings to heaven.",
    "Ganghwa Island, west of Seoul, South Korea",
  ],
};

export function getMythMapPlaces(): MythMapPlace[] {
  const traditions = getPantheonShortNames();
  return locationsJson.flatMap((location) => {
    const entry = MYTH_MAP_CLUES[location.id];
    if (
      !entry ||
      location.geography !== "physical" ||
      location.latitude == null ||
      location.longitude == null
    ) {
      return [];
    }
    return [
      {
        id: location.id,
        name: location.name,
        tradition: traditions[location.pantheonId] ?? "",
        clue: entry[0],
        region: entry[1],
        lat: location.latitude,
        lng: location.longitude,
      },
    ];
  });
}
