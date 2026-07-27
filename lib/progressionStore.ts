import { campaignTables } from "@/data/campaignTables";
import { applyCompletedRunToProgress, defaultCampaignProgress, finalizeCampaignRun, isCampaignRun } from "@/engine/campaignEngine";
import { emptyOpponentMastery } from "@/engine/opponentMastery";
import type { OpponentKind } from "@/types/poker";
import type { CampaignRun, PersistedGameData } from "@/types/progression";

export const GAME_DATA_VERSION = 2;
export const GAME_DATA_KEY = "fold-or-shove:game-data";
const LEGACY_RUN_KEY = "fold-or-shove:run";

const opponentIds: OpponentKind[] = ["station", "rock", "maniac", "grinder", "trapper"];

export function defaultGameData(): PersistedGameData {
  return {
    version: GAME_DATA_VERSION,
    campaignProgress: defaultCampaignProgress(),
    campaignRuns: [],
    activeCampaignRun: null,
    lastCampaignRun: null,
    dailyResults: [],
    weeklyResults: [],
    lastChallengeResult: null,
    leaderboardEntries: [],
    opponentMastery: Object.fromEntries(
      opponentIds.map((id) => [id, emptyOpponentMastery(id)]),
    ) as PersistedGameData["opponentMastery"],
  };
}

export function migratePersistedGameData(value: unknown): PersistedGameData {
  const fallback = defaultGameData();
  if (!value || typeof value !== "object") return fallback;
  const source = value as Partial<PersistedGameData>;
  const progress = source.campaignProgress ?? fallback.campaignProgress;
  return {
    version: GAME_DATA_VERSION,
    campaignProgress: {
      ...fallback.campaignProgress,
      ...progress,
      unlockedTableIds: progress.unlockedTableIds?.length ? progress.unlockedTableIds : [campaignTables[0]!.id],
      completedTableIds: progress.completedTableIds ?? [],
      completedMissionIds: progress.completedMissionIds ?? [],
      tableProgress: progress.tableProgress ?? {},
    },
    campaignRuns: Array.isArray(source.campaignRuns) ? source.campaignRuns.filter(isCampaignRun) : [],
    activeCampaignRun: isCampaignRun(source.activeCampaignRun) ? source.activeCampaignRun : null,
    lastCampaignRun: isCampaignRun(source.lastCampaignRun) ? source.lastCampaignRun : null,
    dailyResults: Array.isArray(source.dailyResults) ? source.dailyResults : [],
    weeklyResults: Array.isArray(source.weeklyResults) ? source.weeklyResults : [],
    lastChallengeResult: source.lastChallengeResult ?? null,
    leaderboardEntries: Array.isArray(source.leaderboardEntries) ? source.leaderboardEntries : [],
    opponentMastery: Object.fromEntries(opponentIds.map((id) => [
      id,
      { ...fallback.opponentMastery[id], ...(source.opponentMastery?.[id] ?? {}) },
    ])) as PersistedGameData["opponentMastery"],
  };
}

export function loadGameData(storage?: Pick<Storage, "getItem">): PersistedGameData {
  if (!storage && typeof window === "undefined") return defaultGameData();
  const target = storage ?? window.localStorage;
  try {
    const raw = target.getItem(GAME_DATA_KEY);
    if (raw) return migratePersistedGameData(JSON.parse(raw));
    const legacyRun = target.getItem(LEGACY_RUN_KEY);
    const migrated = defaultGameData();
    if (legacyRun) {
      const parsed = JSON.parse(legacyRun) as unknown;
      if (isCampaignRun(parsed)) migrated.activeCampaignRun = parsed;
    }
    return migrated;
  } catch {
    return defaultGameData();
  }
}

export function saveGameData(data: PersistedGameData, storage?: Pick<Storage, "setItem">): void {
  if (!storage && typeof window === "undefined") return;
  (storage ?? window.localStorage).setItem(GAME_DATA_KEY, JSON.stringify({ ...data, version: GAME_DATA_VERSION }));
}

export function saveActiveCampaignRun(run: CampaignRun, storage?: Pick<Storage, "getItem" | "setItem">): PersistedGameData {
  const data = loadGameData(storage);
  const next = { ...data, activeCampaignRun: run };
  saveGameData(next, storage);
  return next;
}

export function saveFinishedCampaignRun(run: CampaignRun, storage?: Pick<Storage, "getItem" | "setItem">): PersistedGameData {
  const data = loadGameData(storage);
  const finished = run.mastery ? run : finalizeCampaignRun(run);
  const alreadySaved = data.campaignRuns.some((item) => item.id === finished.id);
  const averageDecisionTime = finished.decisionHistory.length
    ? Math.round(finished.decisionHistory.reduce((sum, item) => sum + item.decisionTimeMs, 0) / finished.decisionHistory.length)
    : 0;
  const leaderboardEntry = {
    id: `campaign-${finished.id}`,
    category: "campaign" as const,
    period: "all-time",
    displayName: "You",
    masteryScore: finished.mastery?.total ?? 0,
    accuracy: finished.decisions ? Math.round(finished.correct / finished.decisions * 100) : 0,
    endingBankroll: finished.bankroll,
    bestStreak: finished.bestStrongDecisionStreak,
    averageDecisionTime,
    grade: finished.grade ?? "F" as const,
    isCurrentPlayer: true,
    createdAt: finished.endedAt ?? new Date().toISOString(),
  };
  const next = {
    ...data,
    activeCampaignRun: null,
    lastCampaignRun: finished,
    campaignRuns: alreadySaved ? data.campaignRuns : [...data.campaignRuns, finished],
    leaderboardEntries: alreadySaved
      ? data.leaderboardEntries
      : [...data.leaderboardEntries.filter((entry) => entry.id !== leaderboardEntry.id), leaderboardEntry],
    campaignProgress: alreadySaved
      ? data.campaignProgress
      : applyCompletedRunToProgress(data.campaignProgress, finished),
  };
  saveGameData(next, storage);
  return next;
}

export function resumeActiveCampaignRun(storage?: Pick<Storage, "getItem">): CampaignRun | null {
  return loadGameData(storage).activeCampaignRun;
}
