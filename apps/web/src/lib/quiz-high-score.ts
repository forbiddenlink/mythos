/**
 * Per-quiz high-score keys in localStorage. Storage can be blocked or full,
 * and a stored value can be junk, so a read never returns a non-finite or
 * negative number and a write is never allowed to throw.
 */

import { useCallback } from "react";
import { useLocalStorageState } from "@/hooks/use-local-storage-state";

export function parseHighScore(raw: string | null): number {
  // Only a plain non-negative integer counts; "1.5" or "12garbage" is junk.
  if (raw === null || !/^\d+$/.test(raw)) return 0;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) ? parsed : 0;
}

export function serializeHighScore(score: number): string {
  return String(Math.floor(score));
}

/** High score for `key`: 0 until hydrated, then the stored value. */
export function useHighScore(key: string): [number, (score: number) => void] {
  const [score, setScore] = useLocalStorageState(
    key,
    parseHighScore,
    serializeHighScore,
    0,
  );
  const saveScore = useCallback(
    (next: number) => {
      if (!Number.isFinite(next) || next < 0) return;
      setScore(next);
    },
    [setScore],
  );
  return [score, saveScore];
}
