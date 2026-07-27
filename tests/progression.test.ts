import { describe, expect, it } from "vitest";
import { campaignTables } from "@/data/campaignTables";
import {
  applyCompletedRunToProgress,
  calculateMasteryScore,
  completeCampaignHand,
  createCampaignRun,
  defaultCampaignProgress,
  evaluateCampaignStatus,
  finalizeCampaignRun,
  gradeForMastery,
  recordCampaignDecision,
} from "@/engine/campaignEngine";
import {
  canSaveOfficialDaily,
  canSaveOfficialWeekly,
  compareLeaderboardEntries,
  dailyChallengeSeed,
  isoWeekKey,
  weeklyChallengeSeed,
} from "@/engine/challengeEngine";
import { masteryRank } from "@/engine/opponentMastery";
import { calculateAccuracy, isCorrectDecision } from "@/engine/scoring";
import {
  GAME_DATA_VERSION,
  loadGameData,
  migratePersistedGameData,
  resumeActiveCampaignRun,
  saveActiveCampaignRun,
} from "@/lib/progressionStore";
import { LocalLeaderboardRepository } from "@/lib/leaderboardRepository";
import type { DecisionRating, HandResult, PlayerAction, StreetDecisionReview } from "@/types/poker";
import type { CampaignRun, LeaderboardEntry } from "@/types/progression";

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

const review = (
  rating: DecisionRating = "Strong",
  action: PlayerAction = "call",
  score = rating === "Optimal" ? 95 : rating === "Strong" ? 80 : rating === "Acceptable" ? 60 : 20,
  strategicallyValid = rating !== "Questionable" && rating !== "Poor",
): StreetDecisionReview => ({
  sequence: 1,
  street: "flop",
  board: [],
  pot: 1000,
  toCall: 250,
  playerStack: 4000,
  decision: {
    selectedAction: action,
    recommendedAction: action,
    score,
    rating,
    strategicallyValid,
    actionScores: { [action]: score },
    explanation: "Test decision",
    concepts: ["Pot Odds"],
    requiredEquity: 0.2,
    estimatedEquity: 0.5,
  },
});

const handResult = (bankrollAfter: number, streetReview = review()): HandResult => ({
  scenarioId: "test",
  seed: "test-seed",
  decision: streetReview.decision,
  opponentCards: [{ rank: "A", suit: "spades" }, { rank: "K", suit: "spades" }],
  opponentAction: "Calls",
  board: [],
  playerHand: { category: "High Card", rank: 0, kickers: [], description: "high card" },
  opponentHand: { category: "High Card", rank: 0, kickers: [], description: "high card" },
  winner: "player",
  delta: bankrollAfter - 5000,
  potAwarded: Math.max(0, bankrollAfter - 5000),
  bankrollAfter,
  playedAt: new Date(0).toISOString(),
  streetDecisions: 1,
  streetReviews: [streetReview],
});

const recordedRun = (overrides: Partial<CampaignRun> = {}) => {
  const created = createCampaignRun(campaignTables[0]!, "unit-run", new Date(0).toISOString());
  return {
    ...recordCampaignDecision(created, review(), "rock", "Pot odds", 1000),
    ...overrides,
  };
};

describe("central decision accuracy", () => {
  it("uses ratings and the engine validity flag rather than hand outcome", () => {
    expect(isCorrectDecision(review("Optimal").decision)).toBe(true);
    expect(isCorrectDecision(review("Strong").decision)).toBe(true);
    expect(isCorrectDecision(review("Acceptable", "call", 60, true).decision)).toBe(true);
    expect(isCorrectDecision(review("Acceptable", "call", 60, false).decision)).toBe(false);
    expect(isCorrectDecision(review("Questionable").decision)).toBe(false);
    expect(isCorrectDecision(review("Poor").decision)).toBe(false);
    expect(calculateAccuracy(3, 4)).toBe(75);
  });
});

describe("campaign run rules", () => {
  it("starts with the configured bankroll and objective", () => {
    const run = createCampaignRun(campaignTables[0]!, "start-test");
    expect(run.bankroll).toBe(5000);
    expect(run.objective.bankrollTarget).toBe(10000);
    expect(run.objective.minimumHands).toBe(10);
  });

  it("requires both goals and the minimum hand count", () => {
    const run = recordedRun({
      bankroll: 10_000,
      objective: { tableId: "backyard-game", bankrollTarget: 10_000, accuracyTarget: 60, minimumHands: 2, maximumHands: 20 },
    });
    expect(completeCampaignHand(run, handResult(10_000)).status).toBe("active");
    expect(evaluateCampaignStatus({ ...run, handsPlayed: 2 })).toBe("cleared");
  });

  it("fails at zero bankroll or when the hand clock expires", () => {
    const broke = recordedRun();
    expect(completeCampaignHand(broke, handResult(0)).status).toBe("failed");
    const clock = recordedRun({
      objective: { tableId: "backyard-game", bankrollTarget: 50_000, accuracyTarget: 60, minimumHands: 1, maximumHands: 1 },
    });
    expect(completeCampaignHand(clock, handResult(6000)).status).toBe("failed");
  });

  it("clears a table and unlocks the next one", () => {
    const run = finalizeCampaignRun({
      ...recordedRun(),
      handsPlayed: 10,
      bankroll: 10_000,
      status: "cleared",
    }, "cleared");
    const progress = applyCompletedRunToProgress(defaultCampaignProgress(), run);
    expect(progress.completedTableIds).toContain("backyard-game");
    expect(progress.unlockedTableIds).toContain("local-cardroom");
  });
});

describe("missions and mastery", () => {
  it("advances and completes a strategic mission", () => {
    const run = createCampaignRun(campaignTables[0]!, "mission-test");
    const missionRun = { ...run, mission: { missionId: "disciplined-folds", current: 2, target: 3, completed: false } };
    const updated = recordCampaignDecision(missionRun, review("Strong", "fold"), "rock", "River discipline", 1200);
    expect(updated.mission.completed).toBe(true);
    expect(updated.mission.current).toBe(3);
  });

  it("calculates transparent components and clamps every input", () => {
    const score = calculateMasteryScore({
      averageDecisionScore: 150,
      difficultyMultiplier: 2,
      bestStrongDecisionStreak: 20,
      startingBankroll: 5000,
      endingBankroll: 50_000,
      targetBankroll: 10_000,
      missionBonus: 999,
    });
    expect(score).toMatchObject({ decisionPoints: 6000, difficultyPoints: 2000, streakPoints: 1000, bankrollPoints: 1000, missionBonus: 400, total: 10400 });
  });

  it("assigns all grade boundaries", () => {
    expect([9000, 8000, 7000, 6000, 5000, 4999].map(gradeForMastery)).toEqual(["S", "A", "B", "C", "D", "F"]);
  });
});

describe("seeded challenges and leaderboards", () => {
  const date = new Date(2026, 6, 27, 12, 0, 0);

  it("generates deterministic local daily and weekly seeds", () => {
    expect(dailyChallengeSeed(date)).toBe("fold-or-shove-daily-2026-07-27");
    expect(weeklyChallengeSeed(date)).toBe(`fold-or-shove-week-${isoWeekKey(date)}`);
    expect(weeklyChallengeSeed(date)).toBe(weeklyChallengeSeed(new Date(2026, 6, 30, 12)));
  });

  it("allows only one official result per period", () => {
    const daily = [{ date: "2026-07-27", official: true }] as never[];
    const weekly = [{ week: "2026-W31", official: true }] as never[];
    expect(canSaveOfficialDaily(daily, "2026-07-27")).toBe(false);
    expect(canSaveOfficialDaily(daily, "2026-07-28")).toBe(true);
    expect(canSaveOfficialWeekly(weekly, "2026-W31")).toBe(false);
  });

  it("uses decision time only after mastery, accuracy, and bankroll", () => {
    const base: LeaderboardEntry = {
      id: "a", category: "daily", period: "today", displayName: "A", masteryScore: 8000,
      accuracy: 80, endingBankroll: 12000, bestStreak: 5, averageDecisionTime: 12000,
      grade: "A", createdAt: new Date(0).toISOString(),
    };
    expect(compareLeaderboardEntries(base, { ...base, id: "b", masteryScore: 7999, averageDecisionTime: 100 })).toBeLessThan(0);
    expect(compareLeaderboardEntries(base, { ...base, id: "b", averageDecisionTime: 13000 })).toBeLessThan(0);
  });

  it("saves a local leaderboard result and reads it back in rank order", async () => {
    const storage = new MemoryStorage();
    const repository = new LocalLeaderboardRepository(storage);
    const entry: LeaderboardEntry = {
      id: "official-daily", category: "daily", period: "2026-07-27", displayName: "You",
      masteryScore: 9100, accuracy: 90, endingBankroll: 15000, bestStreak: 8,
      averageDecisionTime: 12000, grade: "S", isCurrentPlayer: true, createdAt: new Date(0).toISOString(),
    };
    await repository.save(entry);
    const rows = await repository.list("daily", "2026-07-27");
    expect(rows[0]?.id).toBe("official-daily");
    expect(rows.filter((row) => row.id === "official-daily")).toHaveLength(1);
  });
});

describe("versioned persistence and mastery thresholds", () => {
  it("migrates incomplete old data without crashing", () => {
    const migrated = migratePersistedGameData({ version: 1, campaignProgress: { unlockedTableIds: [] } });
    expect(migrated.version).toBe(GAME_DATA_VERSION);
    expect(migrated.campaignProgress.unlockedTableIds).toEqual(["backyard-game"]);
    expect(migrated.opponentMastery.rock.rank).toBe("Unranked");
  });

  it("saves and resumes an active run", () => {
    const storage = new MemoryStorage();
    const run = createCampaignRun(campaignTables[0]!, "resume-test");
    saveActiveCampaignRun(run, storage);
    expect(resumeActiveCampaignRun(storage)?.id).toBe(run.id);
    expect(loadGameData(storage).activeCampaignRun?.bankroll).toBe(5000);
  });

  it("requires meaningful samples for opponent ranks", () => {
    expect(masteryRank(19, 100)).toBe("Unranked");
    expect(masteryRank(20, 60)).toBe("Bronze");
    expect(masteryRank(50, 68)).toBe("Silver");
    expect(masteryRank(100, 74)).toBe("Gold");
    expect(masteryRank(200, 80)).toBe("Platinum");
    expect(masteryRank(300, 85)).toBe("Master");
  });
});
