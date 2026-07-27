import type { GameSettings, HandResult, PlayerStatistics, RunState } from "@/types/poker";
import { isCorrectDecision, isStrongDecision } from "@/engine/scoring";

export const defaultRun: RunState = {
  active: true,
  startingBankroll: 10_000,
  bankroll: 10_000,
  handNumber: 1,
  streak: 0,
  bestStreak: 0,
  correct: 0,
  decisions: 0,
  difficulty: "Beginner",
  largestPotWon: 0,
  largestPotLost: 0,
};

export const defaultSettings: GameSettings = {
  sound: false,
  animationSpeed: "normal",
  reducedMotion: false,
  timer: false,
  beginnerHints: true,
  showPotOdds: true,
  fourColorDeck: false,
  confirmAllIn: true,
};

export const defaultStats: PlayerStatistics = {
  totalHands: 0,
  totalDecisions: 0,
  correctDecisions: 0,
  bankrollHighScore: 10_000,
  longestStreak: 0,
  optimalDecisions: 0,
  strongDecisions: 0,
  acceptableDecisions: 0,
  questionableDecisions: 0,
  poorDecisions: 0,
  byStreet: {
    preflop: { played: 0, correct: 0 },
    flop: { played: 0, correct: 0 },
    turn: { played: 0, correct: 0 },
    river: { played: 0, correct: 0 },
  },
  byOpponent: {
    rock: { played: 0, correct: 0 },
    maniac: { played: 0, correct: 0 },
    station: { played: 0, correct: 0 },
    grinder: { played: 0, correct: 0 },
    trapper: { played: 0, correct: 0 },
  },
  byCategory: {},
  recentHands: [],
  xp: 0,
  level: 1,
  achievements: [],
};

export const KEYS = {
  run: "fold-or-shove:run",
  stats: "fold-or-shove:stats",
  settings: "fold-or-shove:settings",
  tutorial: "fold-or-shove:tutorial-seen",
  lastRun: "fold-or-shove:last-run",
  daily: "fold-or-shove:daily",
};

export function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? { ...fallback, ...JSON.parse(value) } : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal<T>(key: string, value: T): void {
  if (typeof window !== "undefined") window.localStorage.setItem(key, JSON.stringify(value));
}

export function updateStats(
  previous: PlayerStatistics,
  result: HandResult,
  street: keyof PlayerStatistics["byStreet"],
  botId: keyof PlayerStatistics["byOpponent"],
  category: string,
  practice = false,
): PlayerStatistics {
  const reviews = result.streetReviews?.length
    ? result.streetReviews
    : [{
        sequence: 1,
        street,
        board: result.board,
        pot: result.potAwarded,
        toCall: 0,
        playerStack: result.bankrollAfter,
        decision: result.decision,
      }];
  const correctCount = reviews.filter((review) => isCorrectDecision(review.decision)).length;
  let runningStreak = 0;
  let handBestStreak = 0;
  reviews.forEach((review) => {
    runningStreak = isStrongDecision(review.decision) ? runningStreak + 1 : 0;
    handBestStreak = Math.max(handBestStreak, runningStreak);
  });
  const categoryStat = previous.byCategory[category] ?? { played: 0, correct: 0 };
  const byStreet = { ...previous.byStreet };
  reviews.forEach((review) => {
    byStreet[review.street] = {
      played: byStreet[review.street].played + 1,
      correct: byStreet[review.street].correct + (isCorrectDecision(review.decision) ? 1 : 0),
    };
  });
  const optimal = reviews.filter((review) => review.decision.rating === "Optimal").length;
  const strong = reviews.filter((review) => review.decision.rating === "Strong").length;
  const acceptable = reviews.filter((review) => review.decision.rating === "Acceptable").length;
  const questionable = reviews.filter((review) => review.decision.rating === "Questionable").length;
  const poor = reviews.filter((review) => review.decision.rating === "Poor").length;
  const xpEarned = reviews.reduce((sum, review) => sum + Math.max(10, Math.round(review.decision.score / 2)), 0);
  const next: PlayerStatistics = {
    ...previous,
    totalHands: previous.totalHands + 1,
    totalDecisions: previous.totalDecisions + reviews.length,
    correctDecisions: previous.correctDecisions + correctCount,
    bankrollHighScore: practice ? previous.bankrollHighScore : Math.max(previous.bankrollHighScore, result.bankrollAfter),
    longestStreak: Math.max(previous.longestStreak, handBestStreak),
    optimalDecisions: previous.optimalDecisions + optimal,
    strongDecisions: previous.strongDecisions + strong,
    acceptableDecisions: previous.acceptableDecisions + acceptable,
    questionableDecisions: previous.questionableDecisions + questionable,
    poorDecisions: previous.poorDecisions + poor,
    byStreet,
    byOpponent: {
      ...previous.byOpponent,
      [botId]: {
        played: previous.byOpponent[botId].played + reviews.length,
        correct: previous.byOpponent[botId].correct + correctCount,
      },
    },
    byCategory: {
      ...previous.byCategory,
      [category]: {
        played: categoryStat.played + reviews.length,
        correct: categoryStat.correct + correctCount,
      },
    },
    recentHands: [result, ...previous.recentHands].slice(0, 20),
    xp: previous.xp + xpEarned,
    level: Math.floor((previous.xp + xpEarned) / 500) + 1,
    achievements: [...previous.achievements],
  };
  if (!next.achievements.includes("first-read")) next.achievements.push("first-read");
  if (next.correctDecisions >= 5 && !next.achievements.includes("five-correct")) next.achievements.push("five-correct");
  if (next.longestStreak >= 10 && !next.achievements.includes("ten-streak")) next.achievements.push("ten-streak");
  if (next.bankrollHighScore > 10_000 && !next.achievements.includes("builder")) next.achievements.push("builder");
  return next;
}
