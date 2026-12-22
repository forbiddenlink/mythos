import { describe, expect, it } from "vitest";
import { getMythMapPlaces, MYTH_MAP_CLUES } from "@/lib/data/myth-map-places";
import {
  buildRounds,
  distanceKm,
  formatKm,
  guessPoints,
  MYTH_MAP_ROUNDS,
  parseSave,
  pickRound,
  scoreGuess,
  shareText,
} from "@/lib/myth-map";

const places = getMythMapPlaces();
const rounds = buildRounds(places);

describe("myth map places", () => {
  it("resolves every clue to a real place in the catalog", () => {
    expect(places.map((p) => p.id).sort()).toEqual(
      Object.keys(MYTH_MAP_CLUES).sort(),
    );
    expect(places.every((p) => p.tradition.length > 0)).toBe(true);
  });

  it("does not give the region away in the clue", () => {
    const generic = new Set(["Black", "Central", "Northern", "Southern"]);
    for (const { id, clue, region } of places) {
      const names = (region.match(/\p{Lu}[\p{L}ʻ]{3,}/gu) ?? []).filter(
        (word) => !generic.has(word),
      );
      for (const word of names) expect(clue, id).not.toContain(word);
    }
  });
});

describe("rounds", () => {
  it("uses every place once per cycle, three a day", () => {
    const ids = rounds.flat().map((p) => p.id);
    expect(places.length % MYTH_MAP_ROUNDS).toBe(0);
    expect(new Set(ids).size).toBe(places.length);
    expect(rounds.every((r) => r.length === MYTH_MAP_ROUNDS)).toBe(true);
  });

  it("never fills a day from one tradition", () => {
    for (const round of rounds) {
      expect(new Set(round.map((p) => p.tradition)).size).toBeGreaterThan(1);
    }
  });

  it("gives the same round all day and no repeats the next day", () => {
    const morning = pickRound(places, new Date(2026, 11, 22, 0, 5));
    const night = pickRound(places, new Date(2026, 11, 22, 23, 55));
    const tomorrow = pickRound(places, new Date(2026, 11, 23, 9));
    expect(night).toEqual(morning);
    const ids = new Set(morning.map((p) => p.id));
    expect(tomorrow.some((p) => ids.has(p.id))).toBe(false);
    expect(pickRound(places, new Date(2026, 11, 23), 1)).toEqual(morning);
  });

  it("handles an empty pool", () => {
    expect(pickRound([], new Date())).toEqual([]);
  });
});

describe("scoring", () => {
  it("measures great-circle distance, including over the date line", () => {
    const london = { lat: 51.5074, lng: -0.1278 };
    const paris = { lat: 48.8566, lng: 2.3522 };
    expect(distanceKm(london, paris)).toBeCloseTo(344, 0);
    expect(
      distanceKm({ lat: 0, lng: 179 }, { lat: 0, lng: -179 }),
    ).toBeCloseTo(222, 0);
  });

  it("falls with distance and with the hint", () => {
    expect(guessPoints(0, false)).toBe(100);
    expect(guessPoints(50, false)).toBe(100);
    expect(guessPoints(500, false)).toBe(74);
    expect(guessPoints(1000, false)).toBe(53);
    expect(guessPoints(3000, false)).toBe(14);
    expect(guessPoints(0, true)).toBe(75);
    expect(guessPoints(20000, false)).toBe(0);
  });

  it("scores a pin on the place as full marks", () => {
    const [place] = places;
    const guess = { ...place, placeId: place.id, hint: false };
    expect(scoreGuess(place, guess)).toEqual({ km: 0, points: 100 });
  });
});

describe("saved rounds", () => {
  const [round] = rounds;
  const guess = { placeId: round[0].id, lat: 10, lng: 20, hint: true };
  const save = { date: "2026-12-22", guesses: [guess], hintFor: round[1].id };

  it("restores the day's guesses and open hint", () => {
    expect(parseSave(JSON.stringify(save), "2026-12-22", round)).toEqual(save);
  });

  it.each([
    ["nothing", null],
    ["broken JSON", "{"],
    ["another day", JSON.stringify({ ...save, date: "2026-12-21" })],
    [
      "another round",
      JSON.stringify({ ...save, guesses: [{ ...guess, placeId: "x" }] }),
    ],
    [
      "a bad coordinate",
      JSON.stringify({ ...save, guesses: [{ ...guess, lat: 900 }] }),
    ],
    [
      "too many guesses",
      JSON.stringify({ ...save, guesses: [guess, guess, guess, guess] }),
    ],
  ])("rejects %s", (_label, raw) => {
    expect(parseSave(raw, "2026-12-22", round)).toBeNull();
  });
});

describe("text", () => {
  it("rounds distances to what a click can mean", () => {
    expect(formatKm(12)).toBe("under 50 km");
    expect(formatKm(347)).toBe("350 km");
    expect(formatKm(2345)).toBe("2,300 km");
  });

  it("shares the score without naming a place", () => {
    const text = shareText("2026-12-22", [
      { km: 10, points: 100 },
      { km: 500, points: 74 },
      { km: 2345, points: 22 },
    ]);
    expect(text).toBe(
      "Myth Map 2026-12-22: 196/300\nOff by under 50 km · 500 km · 2,300 km",
    );
  });
});
