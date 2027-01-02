import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/dynamic", () => ({
  default: () =>
    function CanvasStub({
      onPin,
    }: {
      onPin: (p: { lat: number; lng: number }) => void;
    }) {
      return (
        <button type="button" onClick={() => onPin({ lat: 1, lng: 2 })}>
          Drop pin
        </button>
      );
    },
}));
vi.mock("@/lib/analytics/events", () => ({ trackEvent: vi.fn() }));

import { MythMapGame } from "@/components/games/MythMapGame";
import { getLocalToday } from "@/lib/date";
import { pickRound, type MythMapPlace } from "@/lib/myth-map";

const KEY = "mythos-atlas-myth-map";
const places: MythMapPlace[] = Array.from({ length: 10 }, (_, i) => ({
  id: `p${i}`,
  name: `Place ${i}`,
  tradition: "Greek",
  clue: `Clue ${i}`,
  region: `Region ${i}`,
  lat: i,
  lng: i,
}));

/** What another tab leaves behind once it has finished today's round. */
function finishElsewhere(date = getLocalToday()) {
  const guesses = pickRound(places, new Date()).map((p) => ({
    placeId: p.id,
    lat: p.lat,
    lng: p.lng,
    hint: false,
  }));
  const raw = JSON.stringify({ date, guesses, hintFor: null });
  localStorage.setItem(KEY, raw);
  return raw;
}

describe("MythMapGame with a second tab", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-05-10T12:00:00Z"));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("does not let a stale hint overwrite a finished daily result", () => {
    render(<MythMapGame places={places} />);
    const saved = finishElsewhere();
    fireEvent.click(screen.getByRole("button", { name: /Hint/ }));
    expect(localStorage.getItem(KEY)).toBe(saved);
    expect(screen.getByText("Today's result")).toBeInTheDocument();
  });

  it("does not let a stale guess overwrite a finished daily result", () => {
    render(<MythMapGame places={places} />);
    fireEvent.click(screen.getByRole("button", { name: "Drop pin" }));
    const saved = finishElsewhere();
    fireEvent.click(screen.getByRole("button", { name: "Confirm guess" }));
    expect(localStorage.getItem(KEY)).toBe(saved);
  });

  it("catches up when another tab writes the save", () => {
    render(<MythMapGame places={places} />);
    finishElsewhere();
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
    });
    expect(screen.getByText("Today's result")).toBeInTheDocument();
  });

  it("does not overwrite a newer day from a round left open overnight", () => {
    render(<MythMapGame places={places} />);
    fireEvent.click(screen.getByRole("button", { name: /Hint/ }));
    vi.setSystemTime(new Date("2026-05-11T12:00:00Z"));
    const saved = finishElsewhere();
    fireEvent.click(screen.getByRole("button", { name: "Drop pin" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm guess" }));
    expect(localStorage.getItem(KEY)).toBe(saved);
  });
});
