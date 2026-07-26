import type { GameSettings, HandResult, PlayerStatistics, RunState } from "@/types/poker";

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
  correctDecisions: 0,
  bankrollHighScore: 10_000,
  longestStreak: 0,
  optimalDecisions: 0,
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
  const correct = result.decision.score >= 75;
  const streak = correct ? (previous.recentHands.filter((hand) => hand.decision.score >= 75).slice(0, 9).length + 1) : 0;
  const categoryStat = previous.byCategory[category] ?? { played: 0, correct: 0 };
  const next: PlayerStatistics = {
    ...previous,
    totalHands: previous.totalHands + 1,
    correctDecisions: previous.correctDecisions + (correct ? 1 : 0),
    bankrollHighScore: practice ? previous.bankrollHighScore : Math.max(previous.bankrollHighScore, result.bankrollAfter),
    longestStreak: Math.max(previous.longestStreak, streak),
    optimalDecisions: previous.optimalDecisions + (result.decision.rating === "Optimal" ? 1 : 0),
    questionableDecisions: previous.questionableDecisions + (result.decision.rating === "Questionable" ? 1 : 0),
    poorDecisions: previous.poorDecisions + (result.decision.rating === "Poor" ? 1 : 0),
    byStreet: {
      ...previous.byStreet,
      [street]: {
        played: previous.byStreet[street].played + 1,
        correct: previous.byStreet[street].correct + (correct ? 1 : 0),
      },
    },
    byOpponent: {
      ...previous.byOpponent,
      [botId]: {
        played: previous.byOpponent[botId].played + 1,
        correct: previous.byOpponent[botId].correct + (correct ? 1 : 0),
      },
    },
    byCategory: {
      ...previous.byCategory,
      [category]: {
        played: categoryStat.played + 1,
        correct: categoryStat.correct + (correct ? 1 : 0),
      },
    },
    recentHands: [result, ...previous.recentHands].slice(0, 20),
    xp: previous.xp + Math.max(10, Math.round(result.decision.score / 2)),
    level: Math.floor((previous.xp + Math.max(10, Math.round(result.decision.score / 2))) / 500) + 1,
    achievements: [...previous.achievements],
  };
  if (!next.achievements.includes("first-read")) next.achievements.push("first-read");
  if (next.correctDecisions >= 5 && !next.achievements.includes("five-correct")) next.achievements.push("five-correct");
  if (next.longestStreak >= 10 && !next.achievements.includes("ten-streak")) next.achievements.push("ten-streak");
  if (next.bankrollHighScore > 10_000 && !next.achievements.includes("builder")) next.achievements.push("builder");
  return next;
}
