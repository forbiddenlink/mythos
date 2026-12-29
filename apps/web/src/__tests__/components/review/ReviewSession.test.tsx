import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReviewCard } from "@/lib/spaced-repetition";
import { ReviewSession } from "@/components/review/ReviewSession";

const reviewCard = vi.fn();
const generateCardsFromProgress = vi.fn(() => Promise.resolve());
const cards = ["one", "two", "three"].map((id) => ({ id }) as ReviewCard);

vi.mock("@/providers/review-provider", () => ({
  useReview: () => ({
    dueCards: cards,
    reviewCard,
    generateCardsFromProgress,
    getTodayStats: () => ({ reviewed: 0, correct: 0 }),
    reviewState: { stats: { totalReviewed: 1, currentStreak: 0 } },
  }),
}));

// AnimatePresence keeps the leaving card, with its old handler, on screen for
// the exit animation. Every handler handed out is kept here to click late.
const handlers: Array<(rating: 3 | 1) => void> = [];
vi.mock("@/components/review/FlashCard", () => ({
  FlashCard: ({
    card,
    onRate,
  }: {
    card: ReviewCard;
    onRate: (rating: 3 | 1) => void;
  }) => {
    handlers.push(onRate);
    return <button onClick={() => onRate(3)}>Rate {card.id}</button>;
  },
}));
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children }: { children?: React.ReactNode }) => (
      <div>{children}</div>
    ),
  },
  AnimatePresence: ({ children }: { children?: React.ReactNode }) => (
    <>{children}</>
  ),
}));

describe("ReviewSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    handlers.length = 0;
  });

  it("counts a second click on the leaving card once", () => {
    render(<ReviewSession />);
    const rateFirst = handlers.at(-1)!;
    act(() => rateFirst(3));
    act(() => rateFirst(3));

    expect(reviewCard).toHaveBeenCalledTimes(1);
    expect(screen.getByText("1 correct")).toBeInTheDocument();
    expect(screen.getByText("Card 2 of 3")).toBeInTheDocument();
  });

  it("rates every card, and again after a restart", () => {
    render(<ReviewSession />);
    for (const { id } of cards) {
      fireEvent.click(screen.getByText(`Rate ${id}`));
    }
    expect(reviewCard.mock.calls.map(([id]) => id)).toEqual([
      "one",
      "two",
      "three",
    ]);

    fireEvent.click(screen.getByText("Review Again"));
    fireEvent.click(screen.getByText("Rate one"));
    expect(reviewCard).toHaveBeenCalledTimes(4);
    expect(screen.getByText("1 correct")).toBeInTheDocument();
  });
});
