import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import {
  MythologyQuiz,
  type MythologyQuizPool,
  type QuizPoolDeity,
} from "@/components/quiz/MythologyQuiz";

vi.mock("@/hooks/use-progress", () => ({
  useProgress: () => ({
    recordQuizScore: vi.fn(),
    trackQuizCompletion: vi.fn(),
  }),
}));
vi.mock("@/providers/review-provider", () => ({
  useReview: () => ({ queueDeityForReview: vi.fn() }),
}));
// Keep the pool order, so the first deities are always the wrong answers.
vi.mock("@/lib/shuffle", () => ({ shuffle: <T,>(items: T[]) => [...items] }));

const deity = (
  id: string,
  domain: string[],
  symbols: string[],
): QuizPoolDeity => ({
  id,
  name: id,
  slug: id,
  domain,
  symbols,
  pantheonId: "test",
  gender: "male",
});

const pool = (
  deities: QuizPoolDeity[],
  relationships: MythologyQuizPool["relationships"] = [],
): MythologyQuizPool => ({
  deities,
  relationships,
  creatures: [],
  artifacts: [],
  locations: [],
});

/** Math.random() returns `pick` for the first draws, so the target is fixed. */
function renderQuiz(data: MythologyQuizPool, draws: number[]) {
  const queue = [...draws];
  let n = 0;
  vi.spyOn(Math, "random").mockImplementation(
    () => queue.shift() ?? (n++ % 97) / 97,
  );
  render(<MythologyQuiz pool={data} />);
}

const FILLERS = ["Filler1", "Filler2", "Filler3"].map((id) =>
  deity(id, [`${id} domain`], [`${id} symbol`]),
);

describe("MythologyQuiz wrong answers", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("does not offer a second deity with the domain it asks about", () => {
    const deities = [
      deity("Rival", ["war"], ["shield"]),
      ...FILLERS,
      deity("Target", ["War"], ["spear"]),
    ];
    // Category, target, then "domain rather than symbol".
    renderQuiz(pool(deities), [0, 0.99, 0.9]);
    expect(
      screen.getByText("Which deity is associated with War?"),
    ).toBeInTheDocument();
    expect(screen.getByText("Target")).toBeInTheDocument();
    expect(screen.queryByText("Rival")).toBeNull();
  });

  it("does not offer a second deity with the symbol it asks about", () => {
    const deities = [
      deity("Rival", ["sea"], ["Spear"]),
      ...FILLERS,
      deity("Target", ["war"], ["spear"]),
    ];
    renderQuiz(pool(deities), [0, 0.99, 0.1]);
    expect(
      screen.getByText("Which deity is symbolized by spear?"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Rival")).toBeNull();
  });

  it.each([
    ["parent_of", "Mother", "Child", "Who is the parent of Child?"],
    ["sibling_of", "Child", "Mother", "Who is the sibling of Child?"],
  ])(
    "does not offer a second right answer to a %s question",
    (relationshipType, fromDeityId, toDeityId, question) => {
      const deities = [
        deity("Mother", ["a"], ["a"]),
        ...FILLERS,
        deity("Father", ["b"], ["b"]),
        deity("Child", ["c"], ["c"]),
      ];
      renderQuiz(
        pool(deities, [
          {
            id: "asked",
            fromDeityId: "Father",
            toDeityId: "Child",
            relationshipType,
          },
          { id: "other", fromDeityId, toDeityId, relationshipType },
        ]),
        [0, 0],
      );
      expect(screen.getByText(question)).toBeInTheDocument();
      expect(screen.getByText("Father")).toBeInTheDocument();
      expect(screen.queryByText("Mother")).toBeNull();
      // The subject of the question is never its own relative.
      expect(screen.queryByText("Child")).toBeNull();
    },
  );
});
