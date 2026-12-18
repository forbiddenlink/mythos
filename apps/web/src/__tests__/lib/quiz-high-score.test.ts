import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseHighScore, useHighScore } from "@/lib/quiz-high-score";

const KEY = "mythos_test_highscore";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("parseHighScore", () => {
  it("returns 0 when unset", () => {
    expect(parseHighScore(null)).toBe(0);
  });

  it("reads a stored score", () => {
    expect(parseHighScore("7")).toBe(7);
  });

  it.each(["abc", "-3", "NaN", "Infinity", "", "1.5"])("rejects %j", (raw) => {
    expect(parseHighScore(raw)).toBe(0);
  });
});

describe("useHighScore", () => {
  it("reads a stored score", () => {
    localStorage.setItem(KEY, "7");
    const { result } = renderHook(() => useHighScore(KEY));
    expect(result.current[0]).toBe(7);
  });

  it("returns 0 when storage access throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { result } = renderHook(() => useHighScore(KEY));
    expect(result.current[0]).toBe(0);
  });

  it("stores the score and updates the value", () => {
    const { result } = renderHook(() => useHighScore(KEY));
    act(() => result.current[1](9));
    expect(localStorage.getItem(KEY)).toBe("9");
    expect(result.current[0]).toBe(9);
  });

  it("ignores non-finite and negative scores", () => {
    const { result } = renderHook(() => useHighScore(KEY));
    act(() => result.current[1](Number.NaN));
    act(() => result.current[1](-1));
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(result.current[0]).toBe(0);
  });

  it("keeps the score visible when storage is full", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    const { result } = renderHook(() => useHighScore(KEY));
    act(() => result.current[1](5));
    expect(result.current[0]).toBe(5);
  });
});
