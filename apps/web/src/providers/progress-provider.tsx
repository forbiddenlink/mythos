"use client";

import { saveLearningValue } from "@/lib/learning-persistence";

import { progressSchema } from "@/lib/learning-backup";
import { LEARNING_KEYS } from "@/lib/learning-keys";

import { getLocalToday, getLocalYesterday } from "@/lib/date";
import {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { trackEvent } from "@/lib/analytics/events";

export interface UserProgress {
  deitiesViewed: string[];
  storiesRead: string[];
  pantheonsExplored: string[];
  locationsVisited: string[];
  quizScores: Record<string, number>;
  achievements: string[];
  dailyStreak: number;
  /** Best daily streak ever reached (carried over from the retired stats store). */
  longestStreak: number;
  /** 2 once the mythology quiz score is stored as a percentage. */
  quizScoresVersion?: number;
  lastVisit: string; // ISO date
  totalXP: number;
  streakFreezes: number;
  quickQuizHighScore: number;
  // Daily challenges
  dailyChallengeStreak: number;
  lastDailyChallengeDate: string;
  claimedDailyChallenges: string[]; // Format: "YYYY-MM-DD:challengeId"
  // Today's activity tracking
  todayActivity: {
    date: string;
    deitiesViewed: string[];
    storiesRead: string[];
    pantheonsViewed: string[];
    quizCompleted: boolean;
    quizScore: number;
  };
}

export interface ProgressStats {
  totalDeitiesViewed: number;
  totalStoriesRead: number;
  totalPantheonsExplored: number;
  totalLocationsVisited: number;
  totalQuizzesTaken: number;
  averageQuizScore: number;
  totalAchievements: number;
  totalXP: number;
  dailyStreak: number;
  longestStreak: number;
  quickQuizHighScore: number;
  dailyChallengeStreak: number;
}

export interface ProgressContextValue {
  progress: UserProgress;
  trackDeityView: (deityId: string, pantheonId?: string) => void;
  trackStoryRead: (storyId: string) => void;
  trackPantheonExplore: (pantheonId: string) => void;
  trackLocationVisit: (locationId: string) => void;
  recordQuizScore: (quizId: string, score: number) => void;
  unlockAchievement: (achievementId: string, xp: number) => void;
  updateStreak: () => void;
  getStats: () => ProgressStats;
  useStreakFreeze: () => boolean;
  addStreakFreeze: (count: number) => void;
  updateQuickQuizHighScore: (score: number) => void;
  // Daily challenges
  claimDailyChallenge: (challengeId: string, xpReward: number) => void;
  isDailyChallengeClaimed: (challengeId: string) => boolean;
  trackQuizCompletion: (score: number) => void;
}

const PROGRESS_STORAGE_KEY = LEARNING_KEYS.progress;

/**
 * quizScores["mythology-quiz"] used to hold the raw correct count of a
 * five-question run, and now holds a percentage like every other quiz. Version
 * 2 of the record marks the rescale as done.
 */
const QUIZ_SCORES_VERSION = 2;
const MYTHOLOGY_QUIZ_ID = "mythology-quiz";
const MYTHOLOGY_QUIZ_QUESTION_COUNT = 5;

const DEFAULT_PROGRESS: UserProgress = {
  deitiesViewed: [],
  storiesRead: [],
  pantheonsExplored: [],
  locationsVisited: [],
  quizScores: {},
  achievements: [],
  dailyStreak: 0,
  longestStreak: 0,
  lastVisit: "",
  totalXP: 0,
  streakFreezes: 2,
  quickQuizHighScore: 0,
  // Daily challenges
  dailyChallengeStreak: 0,
  lastDailyChallengeDate: "",
  claimedDailyChallenges: [],
  todayActivity: {
    date: "",
    deitiesViewed: [],
    storiesRead: [],
    pantheonsViewed: [],
    quizCompleted: false,
    quizScore: 0,
  },
};

export const ProgressContext = createContext<ProgressContextValue | null>(null);

function getToday(): string {
  return getLocalToday();
}

function getYesterday(): string {
  return getLocalYesterday();
}

/**
 * The retired "leaderboard" store kept the best streak per local user id.
 * Read it once so that number survives the move into progress; the old keys
 * are left untouched.
 */
const LEGACY_STATS_STORAGE_KEY = "mythos-atlas-leaderboard";
const LEGACY_USER_ID_STORAGE_KEY = "mythos-atlas-user-id";

export function readLegacyLongestStreak(): number {
  try {
    const userId = localStorage.getItem(LEGACY_USER_ID_STORAGE_KEY);
    const stored = localStorage.getItem(LEGACY_STATS_STORAGE_KEY);
    if (!userId || !stored) return 0;
    const entries: unknown = JSON.parse(stored);
    if (!Array.isArray(entries)) return 0;
    const own = entries.find(
      (entry): entry is { longestStreak: number } =>
        entry !== null &&
        typeof entry === "object" &&
        (entry as { id?: unknown }).id === userId,
    );
    const best = own?.longestStreak;
    return typeof best === "number" && Number.isInteger(best) && best > 0
      ? best
      : 0;
  } catch {
    return 0;
  }
}

function migrateQuizScores(progress: UserProgress): UserProgress {
  if (progress.quizScoresVersion === QUIZ_SCORES_VERSION) return progress;
  const raw = progress.quizScores[MYTHOLOGY_QUIZ_ID];
  const quizScores =
    raw !== undefined && raw <= MYTHOLOGY_QUIZ_QUESTION_COUNT
      ? {
          ...progress.quizScores,
          [MYTHOLOGY_QUIZ_ID]: Math.round(
            (raw / MYTHOLOGY_QUIZ_QUESTION_COUNT) * 100,
          ),
        }
      : progress.quizScores;
  return { ...progress, quizScores, quizScoresVersion: QUIZ_SCORES_VERSION };
}

function loadProgress(): UserProgress {
  if (globalThis.window === undefined) return DEFAULT_PROGRESS;
  try {
    const stored = localStorage.getItem(PROGRESS_STORAGE_KEY);
    let progress = DEFAULT_PROGRESS;
    if (stored) {
      const parsed = JSON.parse(stored);
      // Merge with defaults to handle any missing fields from older versions
      // Keep valid fields from older saves; malformed fields use defaults.
      const fields = Object.entries(progressSchema.shape).map(
        ([key, schema]) => {
          const result = schema.safeParse(parsed?.[key]);
          return [
            key,
            result.success && result.data !== undefined
              ? result.data
              : DEFAULT_PROGRESS[key as keyof typeof DEFAULT_PROGRESS],
          ];
        },
      );
      progress = { ...DEFAULT_PROGRESS, ...Object.fromEntries(fields) };
    }
    const longestStreak = Math.max(
      progress.longestStreak,
      progress.dailyStreak,
      readLegacyLongestStreak(),
    );
    return migrateQuizScores(
      longestStreak === progress.longestStreak
        ? progress
        : { ...progress, longestStreak },
    );
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function saveProgress(progress: UserProgress) {
  saveLearningValue(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
}

export function ProgressProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  const [progress, setProgressState] = useState<UserProgress>(DEFAULT_PROGRESS);
  const [mounted, setMounted] = useState(false);
  // Page effects run before this provider's mount effect, so a view tracked
  // on first render would be overwritten by the saved progress. Queue updates
  // until the saved state is loaded, then replay them on top of it.
  const loadedRef = useRef(false);
  const pendingRef = useRef<Array<(prev: UserProgress) => UserProgress>>([]);
  const setProgress = useCallback(
    (update: (prev: UserProgress) => UserProgress) => {
      if (!loadedRef.current) {
        pendingRef.current.push(update);
        return;
      }
      setProgressState(update);
    },
    [],
  );

  // Hydration-safe: load from localStorage on client mount
  useEffect(() => {
    let initialProgress = loadProgress();
    for (const update of pendingRef.current) {
      initialProgress = update(initialProgress);
    }
    pendingRef.current = [];
    loadedRef.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydration-safe: seed state from localStorage on client mount
    setProgressState(initialProgress);
    saveProgress(initialProgress);
    setMounted(true);
  }, []);

  // Save progress to localStorage when it changes
  useLayoutEffect(() => {
    if (mounted) {
      saveProgress(progress);
    }
  }, [progress, mounted]);

  // Update streak on mount
  useEffect(() => {
    if (mounted) {
      // eslint-disable-next-line react-hooks/immutability -- updateStreak runs once after mount; the compiler's ordering check is a false positive
      updateStreak();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when mount flips, not on every updateStreak identity change
  }, [mounted]);

  // Cross-tab sync: re-read from localStorage when another tab updates it
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === PROGRESS_STORAGE_KEY) {
        setProgressState(loadProgress());
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const updateStreak = useCallback(() => {
    setProgress((prev) => {
      const today = getToday();
      const yesterday = getYesterday();

      // Already visited today, no change needed
      if (prev.lastVisit === today) {
        return prev;
      }

      // Visited yesterday, increment streak
      if (prev.lastVisit === yesterday) {
        const dailyStreak = prev.dailyStreak + 1;
        return {
          ...prev,
          dailyStreak,
          longestStreak: Math.max(prev.longestStreak, dailyStreak),
          lastVisit: today,
        };
      }

      // Streak would break - try to use a freeze if available and streak > 0
      if (
        prev.streakFreezes > 0 &&
        prev.dailyStreak > 0 &&
        prev.lastVisit !== ""
      ) {
        return {
          ...prev,
          streakFreezes: prev.streakFreezes - 1,
          lastVisit: today,
          // Keep the streak intact (don't increment, just preserve)
        };
      }

      // First visit or streak broken (no freeze available), reset to 1
      return {
        ...prev,
        dailyStreak: 1,
        longestStreak: Math.max(prev.longestStreak, 1),
        lastVisit: today,
      };
    });
  }, [setProgress]);

  const useStreakFreeze = useCallback((): boolean => {
    let freezeUsed = false;
    setProgress((prev) => {
      // Can only use freeze if we have one and streak would break
      if (prev.streakFreezes > 0 && prev.dailyStreak > 0) {
        freezeUsed = true;
        return {
          ...prev,
          streakFreezes: prev.streakFreezes - 1,
        };
      }
      return prev;
    });
    return freezeUsed;
  }, [setProgress]);

  const addStreakFreeze = useCallback(
    (count: number) => {
      setProgress((prev) => ({
        ...prev,
        streakFreezes: prev.streakFreezes + count,
      }));
    },
    [setProgress],
  );

  const updateQuickQuizHighScore = useCallback(
    (score: number) => {
      updateStreak();
      setProgress((prev) => {
        if (score <= prev.quickQuizHighScore) {
          return prev;
        }
        return {
          ...prev,
          quickQuizHighScore: score,
        };
      });
    },
    [setProgress, updateStreak],
  );

  const trackDeityView = useCallback(
    (deityId: string, pantheonId?: string) => {
      updateStreak();
      setProgress((prev) => {
        const today = getToday();
        const isNewDeity = !prev.deitiesViewed.includes(deityId);

        // Update today's activity
        const todayActivity =
          prev.todayActivity.date === today
            ? prev.todayActivity
            : {
                date: today,
                deitiesViewed: [],
                storiesRead: [],
                pantheonsViewed: [],
                quizCompleted: false,
                quizScore: 0,
              };

        const updatedTodayActivity = {
          ...todayActivity,
          deitiesViewed: todayActivity.deitiesViewed.includes(deityId)
            ? todayActivity.deitiesViewed
            : [...todayActivity.deitiesViewed, deityId],
          pantheonsViewed:
            pantheonId && !todayActivity.pantheonsViewed.includes(pantheonId)
              ? [...todayActivity.pantheonsViewed, pantheonId]
              : todayActivity.pantheonsViewed,
        };

        return {
          ...prev,
          deitiesViewed: isNewDeity
            ? [...prev.deitiesViewed, deityId]
            : prev.deitiesViewed,
          todayActivity: updatedTodayActivity,
        };
      });
    },
    [setProgress, updateStreak],
  );

  const trackStoryRead = useCallback(
    (storyId: string) => {
      updateStreak();
      setProgress((prev) => {
        const today = getToday();
        const isNewStory = !prev.storiesRead.includes(storyId);

        // Update today's activity
        const todayActivity =
          prev.todayActivity.date === today
            ? prev.todayActivity
            : {
                date: today,
                deitiesViewed: [],
                storiesRead: [],
                pantheonsViewed: [],
                quizCompleted: false,
                quizScore: 0,
              };

        const updatedTodayActivity = {
          ...todayActivity,
          storiesRead: todayActivity.storiesRead.includes(storyId)
            ? todayActivity.storiesRead
            : [...todayActivity.storiesRead, storyId],
        };

        return {
          ...prev,
          storiesRead: isNewStory
            ? [...prev.storiesRead, storyId]
            : prev.storiesRead,
          todayActivity: updatedTodayActivity,
        };
      });
    },
    [setProgress, updateStreak],
  );

  const trackPantheonExplore = useCallback(
    (pantheonId: string) => {
      updateStreak();
      setProgress((prev) => {
        if (prev.pantheonsExplored.includes(pantheonId)) {
          return prev;
        }
        return {
          ...prev,
          pantheonsExplored: [...prev.pantheonsExplored, pantheonId],
        };
      });
    },
    [setProgress, updateStreak],
  );

  const trackLocationVisit = useCallback(
    (locationId: string) => {
      updateStreak();
      setProgress((prev) => {
        if (prev.locationsVisited.includes(locationId)) {
          return prev;
        }
        return {
          ...prev,
          locationsVisited: [...prev.locationsVisited, locationId],
        };
      });
    },
    [setProgress, updateStreak],
  );

  const recordQuizScore = useCallback(
    (quizId: string, score: number) => {
      updateStreak();
      setProgress((prev) => ({
        ...prev,
        quizScores: {
          ...prev.quizScores,
          [quizId]: Math.max(prev.quizScores[quizId] ?? 0, score),
        },
      }));
    },
    [setProgress, updateStreak],
  );

  const unlockAchievement = useCallback(
    (achievementId: string, xp: number) => {
      setProgress((prev) => {
        if (prev.achievements.includes(achievementId)) {
          return prev;
        }
        trackEvent("achievement_unlocked", { achievementId });
        return {
          ...prev,
          achievements: [...prev.achievements, achievementId],
          totalXP: prev.totalXP + xp,
        };
      });
    },
    [setProgress],
  );

  const getStats = useCallback((): ProgressStats => {
    const quizScoresArray = Object.values(progress.quizScores);
    const averageQuizScore =
      quizScoresArray.length > 0
        ? quizScoresArray.reduce((sum, score) => sum + score, 0) /
          quizScoresArray.length
        : 0;

    return {
      totalDeitiesViewed: progress.deitiesViewed.length,
      totalStoriesRead: progress.storiesRead.length,
      totalPantheonsExplored: progress.pantheonsExplored.length,
      totalLocationsVisited: progress.locationsVisited.length,
      totalQuizzesTaken: quizScoresArray.length,
      averageQuizScore: Math.round(averageQuizScore * 10) / 10,
      totalAchievements: progress.achievements.length,
      totalXP: progress.totalXP,
      dailyStreak: progress.dailyStreak,
      longestStreak: Math.max(progress.longestStreak, progress.dailyStreak),
      quickQuizHighScore: progress.quickQuizHighScore,
      dailyChallengeStreak: progress.dailyChallengeStreak,
    };
  }, [progress]);

  // Daily challenge methods
  const claimDailyChallenge = useCallback(
    (challengeId: string, xpReward: number) => {
      setProgress((prev) => {
        const today = getToday();
        const claimKey = `${today}:${challengeId}`;

        // Already claimed today
        if (prev.claimedDailyChallenges.includes(claimKey)) {
          return prev;
        }

        // Calculate new streak
        const yesterday = getYesterday();
        const hadYesterdayClaim = prev.claimedDailyChallenges.some((c) =>
          c.startsWith(`${yesterday}:`),
        );

        let newStreak = 1;
        if (prev.lastDailyChallengeDate === today) {
          newStreak = prev.dailyChallengeStreak;
        } else if (
          prev.lastDailyChallengeDate === yesterday &&
          hadYesterdayClaim
        ) {
          newStreak = prev.dailyChallengeStreak + 1;
        }

        return {
          ...prev,
          claimedDailyChallenges: [...prev.claimedDailyChallenges, claimKey],
          totalXP: prev.totalXP + xpReward,
          dailyChallengeStreak: newStreak,
          lastDailyChallengeDate: today,
        };
      });
    },
    [setProgress],
  );

  const isDailyChallengeClaimed = useCallback(
    (challengeId: string): boolean => {
      const today = getToday();
      const claimKey = `${today}:${challengeId}`;
      return progress.claimedDailyChallenges.includes(claimKey);
    },
    [progress.claimedDailyChallenges],
  );

  const trackQuizCompletion = useCallback(
    (score: number) => {
      updateStreak();
      setProgress((prev) => {
        const today = getToday();

        // Update today's activity
        const todayActivity =
          prev.todayActivity.date === today
            ? prev.todayActivity
            : {
                date: today,
                deitiesViewed: [],
                storiesRead: [],
                pantheonsViewed: [],
                quizCompleted: false,
                quizScore: 0,
              };

        return {
          ...prev,
          todayActivity: {
            ...todayActivity,
            quizCompleted: true,
            quizScore: Math.max(todayActivity.quizScore, score),
          },
        };
      });
    },
    [setProgress, updateStreak],
  );

  const contextValue = useMemo(
    () => ({
      progress,
      trackDeityView,
      trackStoryRead,
      trackPantheonExplore,
      trackLocationVisit,
      recordQuizScore,
      unlockAchievement,
      updateStreak,
      getStats,
      useStreakFreeze,
      addStreakFreeze,
      updateQuickQuizHighScore,
      claimDailyChallenge,
      isDailyChallengeClaimed,
      trackQuizCompletion,
    }),
    [
      progress,
      trackDeityView,
      trackStoryRead,
      trackPantheonExplore,
      trackLocationVisit,
      recordQuizScore,
      unlockAchievement,
      updateStreak,
      getStats,
      useStreakFreeze,
      addStreakFreeze,
      updateQuickQuizHighScore,
      claimDailyChallenge,
      isDailyChallengeClaimed,
      trackQuizCompletion,
    ],
  );

  return (
    <ProgressContext.Provider value={contextValue}>
      {children}
    </ProgressContext.Provider>
  );
}
