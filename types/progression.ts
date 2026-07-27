import type {
  DecisionRating,
  Difficulty,
  HandResult,
  OpponentKind,
  PokerStreet,
  RunState,
  StreetDecisionReview,
} from "@/types/poker";

export type CampaignRunStatus = "active" | "cleared" | "failed" | "abandoned";
export type RunGrade = "S" | "A" | "B" | "C" | "D" | "F";
export type OpponentMasteryRank = "Unranked" | "Bronze" | "Silver" | "Gold" | "Platinum" | "Master";
export type LeaderboardCategory = "daily" | "weekly" | "campaign" | "opponent";

export interface CampaignTable {
  id: string;
  order: number;
  name: string;
  roomLabel: string;
  difficulty: string;
  engineDifficulty: Difficulty;
  startingBankroll: number;
  targetBankroll: number;
  requiredAccuracy: number;
  maximumHands: number;
  minimumHands: number;
  opponents: OpponentKind[];
  scenarioCategories: string[];
  difficultyMultiplier: number;
  unlockAfter?: string;
}

export interface CampaignTableProgress {
  attempts: number;
  completions: number;
  bestMasteryScore: number;
  bestAccuracy: number;
  bestEndingBankroll: number;
  bestGrade?: RunGrade;
}

export interface CampaignProgress {
  unlockedTableIds: string[];
  completedTableIds: string[];
  tableProgress: Record<string, CampaignTableProgress>;
  completedMissionIds: string[];
  totalMasteryScore: number;
  totalCampaignRuns: number;
  updatedAt: string;
}

export interface RunObjective {
  tableId: string;
  bankrollTarget: number;
  accuracyTarget: number;
  minimumHands: number;
  maximumHands: number;
}

export type MissionCriterion =
  | "correct-fold"
  | "no-poor-hands"
  | "correct-call"
  | "correct-value-bet"
  | "avoid-station-bluff"
  | "accuracy-after-hands"
  | "river-fold"
  | "short-stack-shove"
  | "limit-all-in"
  | "bankroll-recovery"
  | "correct-vs-opponent"
  | "strong-streak"
  | "drawing-hand"
  | "no-poor-river";

export interface RunMission {
  id: string;
  title: string;
  description: string;
  criterion: MissionCriterion;
  target: number;
  xpReward: number;
  masteryBonus: number;
  opponentId?: OpponentKind;
}

export interface MissionProgress {
  missionId: string;
  current: number;
  target: number;
  completed: boolean;
  completedAt?: string;
  failed?: boolean;
}

export interface CampaignDecisionRecord {
  handNumber: number;
  opponentId: OpponentKind;
  category: string;
  street: PokerStreet;
  review: StreetDecisionReview;
  decisionTimeMs: number;
}

export interface MasteryScoreBreakdown {
  averageDecisionScore: number;
  decisionPoints: number;
  difficultyPoints: number;
  streakPoints: number;
  bankrollPoints: number;
  missionBonus: number;
  total: number;
}

export interface CampaignRun extends RunState {
  id: string;
  tableId: string;
  status: CampaignRunStatus;
  handsPlayed: number;
  objective: RunObjective;
  mission: MissionProgress;
  decisionHistory: CampaignDecisionRecord[];
  decisionRatingCounts: Record<DecisionRating, number>;
  decisionScoreTotal: number;
  strongDecisionStreak: number;
  bestStrongDecisionStreak: number;
  allInActions: number;
  fellBelowHalf: boolean;
  recoveredBankroll: boolean;
  startedAt: string;
  endedAt?: string;
  seed: string;
  mastery?: MasteryScoreBreakdown;
  grade?: RunGrade;
  lastHand?: HandResult;
}

export interface DailyChallenge {
  id: string;
  date: string;
  seed: string;
  handCount: 10;
}

export interface DailyChallengeResult {
  id: string;
  challengeId: string;
  date: string;
  seed: string;
  official: boolean;
  masteryScore: number;
  accuracy: number;
  endingBankroll: number;
  bestStreak: number;
  averageDecisionTime: number;
  grade: RunGrade;
  completedAt: string;
  challengeType: "daily";
}

export interface WeeklyChallenge {
  id: string;
  week: string;
  seed: string;
  handCount: 30;
}

export interface WeeklyChallengeResult {
  id: string;
  challengeId: string;
  week: string;
  seed: string;
  official: boolean;
  masteryScore: number;
  accuracy: number;
  endingBankroll: number;
  bestStreak: number;
  averageDecisionTime: number;
  grade: RunGrade;
  completedAt: string;
  challengeType: "weekly";
}

export interface LeaderboardEntry {
  id: string;
  category: LeaderboardCategory;
  period: string;
  displayName: string;
  masteryScore: number;
  accuracy: number;
  endingBankroll: number;
  bestStreak: number;
  averageDecisionTime: number;
  grade: RunGrade;
  opponentId?: OpponentKind;
  isCurrentPlayer?: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export interface OpponentMastery {
  opponentId: OpponentKind;
  handsPlayed: number;
  decisions: number;
  correctDecisions: number;
  decisionScoreTotal: number;
  masteryScore: number;
  bestStreak: number;
  currentStreak: number;
  mistakeCounts: Record<string, number>;
  badges: string[];
  rank: OpponentMasteryRank;
}

export interface PersistedGameData {
  version: number;
  campaignProgress: CampaignProgress;
  campaignRuns: CampaignRun[];
  activeCampaignRun: CampaignRun | null;
  lastCampaignRun: CampaignRun | null;
  dailyResults: DailyChallengeResult[];
  weeklyResults: WeeklyChallengeResult[];
  lastChallengeResult: DailyChallengeResult | WeeklyChallengeResult | null;
  leaderboardEntries: LeaderboardEntry[];
  opponentMastery: Record<OpponentKind, OpponentMastery>;
}
