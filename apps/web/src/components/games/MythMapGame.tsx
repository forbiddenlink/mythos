"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StageLoading } from "@/components/layout/tool-stage";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics/events";
import { getLocalToday } from "@/lib/date";
import {
  formatKm,
  MAX_POINTS,
  parseSave,
  pickRound,
  scoreGuess,
  shareText,
  type MapPoint,
  type MythMapGuess,
  type MythMapPlace,
  type MythMapSave,
} from "@/lib/myth-map";
import { shareOrCopy, type ShareOutcome } from "@/lib/quiz-share";

const STORAGE_KEY = "mythos-atlas-myth-map";
const GAME_URL = "https://mythosatlas.com/games/myth-map";
const STAGE_HEIGHT = "h-[52svh] min-h-80 sm:h-[60svh]";

// Leaflet needs `window`, so the map loads only in the browser.
const MythMapCanvas = dynamic(
  () =>
    import("@/components/games/MythMapCanvas").then((mod) => mod.MythMapCanvas),
  {
    ssr: false,
    loading: () => (
      <StageLoading label="Opening the map" className={STAGE_HEIGHT} />
    ),
  },
);

function readSave(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeSave(save: MythMapSave) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Storage full or blocked: the game still works for this visit.
  }
}

interface Game {
  date: string;
  /** 0 is today's round; earlier rounds are practice and are never saved. */
  daysBack: number;
  round: MythMapPlace[];
  guesses: MythMapGuess[];
  hintFor: string | null;
  /** True while the last guess's answer is on screen. */
  revealed: boolean;
}

function openGame(places: readonly MythMapPlace[], daysBack = 0): Game {
  const date = getLocalToday();
  const round = pickRound(places, new Date(), daysBack);
  const save = daysBack === 0 ? parseSave(readSave(), date, round) : null;
  return {
    date,
    daysBack,
    round,
    guesses: save?.guesses ?? [],
    hintFor: save?.hintFor ?? null,
    revealed: false,
  };
}

/**
 * The game brought up to date with what another tab has saved since. Returns the
 * same object when there is nothing newer, so writing it is safe.
 */
function catchUp(game: Game, places: readonly MythMapPlace[]): Game {
  if (game.daysBack !== 0) return game;
  const raw = readSave();
  let savedDate = "";
  try {
    savedDate = String(JSON.parse(raw ?? "null")?.date ?? "");
  } catch {
    // Unreadable save: nothing to catch up with.
  }
  if (savedDate > game.date && savedDate <= getLocalToday()) {
    return openGame(places);
  }
  const save = parseSave(raw, game.date, game.round);
  if (!save) return game;
  const ahead =
    save.guesses.some((saved, i) => {
      const mine = game.guesses[i];
      return saved.lat !== mine?.lat || saved.lng !== mine.lng;
    }) ||
    (save.guesses.length === game.guesses.length &&
      save.hintFor !== null &&
      game.hintFor === null);
  return ahead
    ? { ...game, guesses: save.guesses, hintFor: save.hintFor, revealed: false }
    : game;
}

const SHARE_MESSAGE: Readonly<Record<ShareOutcome, string>> = {
  shared: "Shared.",
  copied: "Result copied.",
  cancelled: "",
  manual: "Copying is blocked here. Select the text below.",
};

export function MythMapGame({ places }: { places: MythMapPlace[] }) {
  const [game, setGame] = useState<Game | null>(null);
  const [pin, setPin] = useState<MapPoint | null>(null);
  const [shareOutcome, setShareOutcome] = useState<ShareOutcome | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The day comes from the reader's clock, so the game opens after hydration.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the round depends on the reader's date and saved guesses
    setGame(openGame(places));
  }, [places]);

  // A tab left open overnight moves on, unless a round is under way.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      setGame((stale) => {
        if (!stale) return stale;
        const current = catchUp(stale, places);
        if (current.date === getLocalToday()) return current;
        const started = current.guesses.length > 0 || current.revealed;
        const finished = current.guesses.length === current.round.length;
        return started && !finished ? current : openGame(places);
      });
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      setGame((current) => current && catchUp(current, places));
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("storage", onStorage);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("storage", onStorage);
    };
  }, [places]);

  /** False when another tab got further, so nothing was written. */
  const update = useCallback(
    (next: Game) => {
      const synced = catchUp(next, places);
      setGame(synced);
      if (synced !== next) return false;
      if (next.daysBack === 0) {
        writeSave({
          date: next.date,
          guesses: next.guesses,
          hintFor: next.hintFor,
        });
      }
      return true;
    },
    [places],
  );

  const results = useMemo(
    () =>
      (game?.guesses ?? []).map((guess, i) => {
        const place = (game as Game).round[i];
        return { place, guess, ...scoreGuess(place, guess) };
      }),
    [game],
  );

  const finished = game !== null && results.length === game.round.length;
  const showResults = finished && !game.revealed;
  const answers = useMemo(() => {
    const shown = showResults ? results : game?.revealed ? results.slice(-1) : [];
    return shown.map(({ place, guess }) => ({ name: place.name, place, guess }));
  }, [results, showResults, game?.revealed]);

  if (!game) {
    return <StageLoading label="Opening the map" className={STAGE_HEIGHT} />;
  }

  const total = results.reduce((sum, r) => sum + r.points, 0);
  const last = results.at(-1);
  const place = game.revealed ? last?.place : game.round[results.length];
  const hintOpen = !game.revealed && place?.id === game.hintFor;
  const isDaily = game.daysBack === 0;

  const confirm = () => {
    if (!pin || !place || game.revealed || finished) return;
    if (isDaily && results.length === 0) {
      trackEvent("quiz_started", { quizId: "myth-map" });
    }
    const guess: MythMapGuess = { ...pin, placeId: place.id, hint: hintOpen };
    const guesses = [...game.guesses, guess];
    const kept = update({ ...game, guesses, hintFor: null, revealed: true });
    setPin(null);
    if (kept && isDaily && guesses.length === game.round.length) {
      trackEvent("quiz_completed", {
        quizId: "myth-map",
        score: total + scoreGuess(place, guess).points,
        total: game.round.length * MAX_POINTS,
      });
    }
  };

  const next = () => {
    setGame({ ...game, revealed: false });
    headingRef.current?.focus();
  };

  const playEarlier = () => {
    setPin(null);
    setShareOutcome(null);
    setGame(openGame(places, game.daysBack + 1));
    headingRef.current?.focus();
  };

  const text = shareText(game.date, results);
  const share = async () => {
    const outcome = await shareOrCopy({
      title: "Myth Map",
      text,
      url: GAME_URL,
      copyText: `${text}\n${GAME_URL}`,
      legacyCopy: true,
    });
    setShareOutcome(outcome);
    if (outcome === "shared" || outcome === "copied") {
      trackEvent("share_clicked", {
        surface: "myth_map",
        method: outcome === "shared" ? "native" : "copy_link",
      });
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-10">
      <div>
        <p className="type-eyebrow">
          {showResults
            ? isDaily
              ? "Today's result"
              : "Practice result"
            : `Place ${game.revealed ? results.length : results.length + 1} of ${game.round.length}${isDaily ? "" : " · Practice"}`}
        </p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mt-2 font-serif text-3xl font-semibold text-foreground focus:outline-none"
        >
          {showResults
            ? `${total} of ${game.round.length * MAX_POINTS}`
            : place?.name}
        </h2>

        {!showResults && place ? (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              {place.tradition}
            </p>
            <p className="mt-4 font-body text-xl leading-snug text-foreground">
              {place.clue}
            </p>
          </>
        ) : null}

        <div role="status" className="mt-4">
          {hintOpen ? <p>{place?.region}</p> : null}
          {game.revealed && last ? (
            <p>
              <strong>{last.points} points.</strong> Your pin was{" "}
              {formatKm(last.km)} away. {last.place.region}.
            </p>
          ) : null}
        </div>

        {showResults ? (
          <ol className="mt-2 divide-y divide-border border-y border-border">
            {results.map(({ place: p, km, points }) => (
              <li key={p.id} className="py-3">
                <div className="flex items-baseline justify-between gap-4">
                  <Link
                    href={`/locations/${p.id}`}
                    className="inline-flex min-h-6 items-center font-serif text-lg text-gold-text underline underline-offset-4"
                  >
                    {p.name}
                  </Link>
                  <span className="tabular-nums">{points}</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {p.region}. Off by {formatKm(km)}.
                </p>
              </li>
            ))}
          </ol>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {showResults ? (
            <>
              {isDaily ? (
                <Button size="lg" onClick={share}>
                  Share result
                </Button>
              ) : null}
              <Button size="lg" variant="outline" onClick={playEarlier}>
                Play an earlier day
              </Button>
            </>
          ) : game.revealed ? (
            <Button size="lg" onClick={next}>
              {finished ? "See your result" : "Next place"}
            </Button>
          ) : (
            <>
              <Button size="lg" onClick={confirm} disabled={!pin}>
                {pin ? "Confirm guess" : "Place your pin"}
              </Button>
              {hintOpen ? null : (
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() =>
                    update({ ...game, hintFor: place?.id ?? null })
                  }
                >
                  Hint (keeps 75%)
                </Button>
              )}
            </>
          )}
        </div>

        {showResults ? (
          <div role="status" className="mt-3 text-sm text-muted-foreground">
            {shareOutcome ? SHARE_MESSAGE[shareOutcome] : ""}
          </div>
        ) : null}
        {showResults && shareOutcome === "manual" ? (
          <textarea
            readOnly
            aria-label="Your result"
            rows={3}
            value={`${text}\n${GAME_URL}`}
            onFocus={(event) => event.currentTarget.select()}
            className="mt-2 w-full rounded-md border border-border bg-background p-3 text-sm"
          />
        ) : null}
      </div>

      <div>
        <MythMapCanvas
          pin={pin}
          answers={answers}
          onPin={setPin}
          onConfirm={confirm}
        />
      </div>
    </div>
  );
}
