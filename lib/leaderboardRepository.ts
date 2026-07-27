import { compareLeaderboardEntries } from "@/engine/challengeEngine";
import { loadGameData, saveGameData } from "@/lib/progressionStore";
import type { LeaderboardCategory, LeaderboardEntry } from "@/types/progression";

export interface LeaderboardRepository {
  list(category: LeaderboardCategory, period?: string): Promise<LeaderboardEntry[]>;
  save(entry: LeaderboardEntry): Promise<LeaderboardEntry>;
}

const demoEntries: LeaderboardEntry[] = [
  { id: "demo-1", category: "daily", period: "demo", displayName: "Demo · RangeReader", masteryScore: 8640, accuracy: 82, endingBankroll: 14800, bestStreak: 7, averageDecisionTime: 11800, grade: "A", isDemo: true, createdAt: "2026-01-01T12:00:00.000Z" },
  { id: "demo-2", category: "weekly", period: "demo", displayName: "Demo · RiverStone", masteryScore: 8120, accuracy: 79, endingBankroll: 13150, bestStreak: 9, averageDecisionTime: 14200, grade: "A", isDemo: true, createdAt: "2026-01-01T12:00:00.000Z" },
  { id: "demo-3", category: "campaign", period: "all-time", displayName: "Demo · ButtonSeat", masteryScore: 7825, accuracy: 76, endingBankroll: 25800, bestStreak: 6, averageDecisionTime: 15600, grade: "B", isDemo: true, createdAt: "2026-01-01T12:00:00.000Z" },
];

export class LocalLeaderboardRepository implements LeaderboardRepository {
  constructor(private readonly storage?: Pick<Storage, "getItem" | "setItem">) {}

  async list(category: LeaderboardCategory, period?: string): Promise<LeaderboardEntry[]> {
    const saved = loadGameData(this.storage).leaderboardEntries.filter((entry) =>
      entry.category === category && (!period || entry.period === period),
    );
    const demos = demoEntries.filter((entry) => entry.category === category);
    return [...saved, ...demos].sort(compareLeaderboardEntries);
  }

  async save(entry: LeaderboardEntry): Promise<LeaderboardEntry> {
    const data = loadGameData(this.storage);
    const withoutDuplicate = data.leaderboardEntries.filter((item) => item.id !== entry.id);
    saveGameData({ ...data, leaderboardEntries: [...withoutDuplicate, entry] }, this.storage);
    return entry;
  }
}

export class SupabaseLeaderboardRepository implements LeaderboardRepository {
  async list(): Promise<LeaderboardEntry[]> {
    throw new Error("Supabase leaderboard storage is not configured. Use LocalLeaderboardRepository until environment credentials and validated server writes are available.");
  }

  async save(): Promise<LeaderboardEntry> {
    throw new Error("Supabase leaderboard storage is not configured. Score submission must be implemented through a validated server endpoint.");
  }
}

export const leaderboardRepository: LeaderboardRepository = new LocalLeaderboardRepository();
