/**
 * Myth Map: three places a day, each marked on an unlabelled world map from a
 * clue. Rules only: data-free and safe for client code. The place pool is
 * built on the server in `@/lib/data/myth-map-places`.
 */
import { localDayNumber } from "@/lib/daily-myth";
import { seededShuffle } from "@/lib/seeded";

export const MYTH_MAP_ROUNDS = 3;
export const MAX_POINTS = 100;
/** Share of the points kept after opening the hint. */
export const HINT_FACTOR = 0.75;

export interface MapPoint {
  lat: number;
  lng: number;
}

export interface MythMapPlace extends MapPoint {
  id: string;
  name: string;
  /** Tradition name shown with the clue. */
  tradition: string;
  clue: string;
  /** Where the place is today: the hint, and part of the answer. */
  region: string;
}

export interface MythMapGuess extends MapPoint {
  placeId: string;
  hint: boolean;
}

/** What a browser keeps for the current day. */
export interface MythMapSave {
  date: string;
  guesses: MythMapGuess[];
  /** The place whose hint is open but not yet guessed. */
  hintFor: string | null;
}

/** Fixed seed for the rotation; changing it reshuffles every day. */
const ROTATION_SEED = 20261222;
const EARTH_RADIUS_KM = 6371;
/** Any guess this close counts as exact: many sites are regions, not points. */
const GRACE_KM = 50;
const FALLOFF_KM = 1500;

/** Great-circle distance in kilometres. */
export function distanceKm(a: MapPoint, b: MapPoint): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) *
      Math.cos(rad(b.lat)) *
      Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** 0 to 100. About 74 at 500 km, 53 at 1,000 km, 14 at 3,000 km. */
export function guessPoints(km: number, hint: boolean): number {
  const base = MAX_POINTS * Math.exp(-Math.max(0, km - GRACE_KM) / FALLOFF_KM);
  return Math.round(hint ? base * HINT_FACTOR : base);
}

export function scoreGuess(
  place: MythMapPlace,
  guess: MythMapGuess,
): { km: number; points: number } {
  const km = distanceKm(place, guess);
  return { km, points: guessPoints(km, guess.hint) };
}

/**
 * Splits the pool into fixed rounds. Each round takes its places from the
 * traditions with the most left, so one tradition rarely fills a day, and
 * every place comes up once before any repeats.
 */
export function buildRounds(places: readonly MythMapPlace[]): MythMapPlace[][] {
  const byTradition = new Map<string, MythMapPlace[]>();
  for (const place of seededShuffle(places, ROTATION_SEED)) {
    const group = byTradition.get(place.tradition);
    if (group) group.push(place);
    else byTradition.set(place.tradition, [place]);
  }
  const rounds: MythMapPlace[][] = [];
  const count = Math.floor(places.length / MYTH_MAP_ROUNDS);
  for (let i = 0; i < count; i++) {
    const fullest = [...byTradition.values()]
      .filter((group) => group.length > 0)
      .sort((a, b) => b.length - a.length);
    const round = fullest
      .slice(0, MYTH_MAP_ROUNDS)
      .map((group) => group.pop() as MythMapPlace);
    while (round.length < MYTH_MAP_ROUNDS) {
      const rest = fullest.find((group) => group.length > 0);
      if (!rest) break;
      round.push(rest.pop() as MythMapPlace);
    }
    rounds.push(seededShuffle(round, ROTATION_SEED + i));
  }
  return seededShuffle(rounds, ROTATION_SEED);
}

/** The round for a date; `daysBack` picks an earlier day's round. */
export function pickRound(
  places: readonly MythMapPlace[],
  date: Date,
  daysBack = 0,
): MythMapPlace[] {
  const rounds = buildRounds(places);
  if (rounds.length === 0) return [];
  const day = localDayNumber(date) - daysBack;
  return rounds[((day % rounds.length) + rounds.length) % rounds.length];
}

const isCoordinate = (value: unknown, limit: number): value is number =>
  typeof value === "number" && Math.abs(value) <= limit;

/** Reads a save, or null when it is damaged, from another day or another round. */
export function parseSave(
  raw: string | null,
  date: string,
  round: readonly MythMapPlace[],
): MythMapSave | null {
  try {
    const save = JSON.parse(raw ?? "null") as Partial<MythMapSave> | null;
    if (save?.date !== date || !Array.isArray(save.guesses)) return null;
    if (save.guesses.length > round.length) return null;
    const valid = save.guesses.every(
      (guess, i) =>
        guess?.placeId === round[i].id &&
        isCoordinate(guess.lat, 90) &&
        isCoordinate(guess.lng, 180) &&
        typeof guess.hint === "boolean",
    );
    if (!valid) return null;
    return {
      date,
      guesses: save.guesses,
      hintFor: typeof save.hintFor === "string" ? save.hintFor : null,
    };
  } catch {
    return null;
  }
}

export function formatKm(km: number): string {
  if (km < GRACE_KM) return `under ${GRACE_KM} km`;
  const step = km < 1000 ? 10 : 100;
  return `${(Math.round(km / step) * step).toLocaleString("en-US")} km`;
}

/** Spoiler-free: distances and score, never place names. */
export function shareText(
  date: string,
  results: readonly { km: number; points: number }[],
): string {
  const total = results.reduce((sum, r) => sum + r.points, 0);
  const distances = results.map((r) => formatKm(r.km)).join(" · ");
  return `Myth Map ${date}: ${total}/${results.length * MAX_POINTS}\nOff by ${distances}`;
}
