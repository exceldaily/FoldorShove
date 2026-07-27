import { calculateMasteryScore, gradeForMastery } from "@/engine/campaignEngine";
import { calculateAccuracy, isCorrectDecision, isStrongDecision } from "@/engine/scoring";
import type { StreetDecisionReview } from "@/types/poker";
import type {
  DailyChallenge,
  DailyChallengeResult,
  LeaderboardEntry,
  WeeklyChallenge,
  WeeklyChallengeResult,
} from "@/types/progression";

export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function dailyChallengeSeed(date = new Date()): string {
  return `fold-or-shove-daily-${localDateKey(date)}`;
}

export function isoWeekKey(date = new Date()): string {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (local.getDay() + 6) % 7;
  local.setDate(local.getDate() - day + 3);
  const firstThursday = new Date(local.getFullYear(), 0, 4);
  const firstDay = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDay + 3);
  const week = 1 + Math.round((local.getTime() - firstThursday.getTime()) / 604_800_000);
  return `${local.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function weeklyChallengeSeed(date = new Date()): string {
  return `fold-or-shove-week-${isoWeekKey(date)}`;
}

export function createDailyChallenge(date = new Date()): DailyChallenge {
  const dateKey = localDateKey(date);
  return { id: dateKey, date: dateKey, seed: dailyChallengeSeed(date), handCount: 10 };
}

export function createWeeklyChallenge(date = new Date()): WeeklyChallenge {
  const week = isoWeekKey(date);
  return { id: week, week, seed: weeklyChallengeSeed(date), handCount: 30 };
}

export function millisecondsUntilNextWeek(date = new Date()): number {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + ((8 - date.getDay()) % 7 || 7));
  next.setHours(0, 0, 0, 0);
  return Math.max(0, next.getTime() - date.getTime());
}

export function challengeSummary(input: {
  reviews: StreetDecisionReview[];
  startingBankroll: number;
  endingBankroll: number;
  targetBankroll: number;
  decisionTimes: number[];
}) {
  const correct = input.reviews.filter((review) => isCorrectDecision(review.decision)).length;
  let streak = 0;
  let bestStreak = 0;
  input.reviews.forEach((review) => {
    streak = isStrongDecision(review.decision) ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  });
  const averageDecisionScore = input.reviews.length
    ? input.reviews.reduce((sum, review) => sum + review.decision.score, 0) / input.reviews.length
    : 0;
  const mastery = calculateMasteryScore({
    averageDecisionScore,
    difficultyMultiplier: 0.8,
    bestStrongDecisionStreak: bestStreak,
    startingBankroll: input.startingBankroll,
    endingBankroll: input.endingBankroll,
    targetBankroll: input.targetBankroll,
  });
  return {
    mastery,
    accuracy: calculateAccuracy(correct, input.reviews.length, 0),
    bestStreak,
    averageDecisionTime: input.decisionTimes.length
      ? Math.round(input.decisionTimes.reduce((sum, value) => sum + value, 0) / input.decisionTimes.length)
      : 0,
    grade: gradeForMastery(mastery.total),
  };
}

export function canSaveOfficialDaily(results: DailyChallengeResult[], date: string): boolean {
  return !results.some((result) => result.date === date && result.official);
}

export function canSaveOfficialWeekly(results: WeeklyChallengeResult[], week: string): boolean {
  return !results.some((result) => result.week === week && result.official);
}

export function compareLeaderboardEntries(a: LeaderboardEntry, b: LeaderboardEntry): number {
  return b.masteryScore - a.masteryScore
    || b.accuracy - a.accuracy
    || b.endingBankroll - a.endingBankroll
    || a.averageDecisionTime - b.averageDecisionTime
    || a.createdAt.localeCompare(b.createdAt);
}
