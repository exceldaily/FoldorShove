import { campaignTableById, campaignTables } from "@/data/campaignTables";
import { missionById, runMissions } from "@/data/missions";
import { seededRandom } from "@/engine/rng";
import { calculateAccuracy, isCorrectDecision, isStrongDecision } from "@/engine/scoring";
import type { HandResult, OpponentKind, StreetDecisionReview } from "@/types/poker";
import type {
  CampaignDecisionRecord,
  CampaignProgress,
  CampaignRun,
  CampaignRunStatus,
  CampaignTable,
  MasteryScoreBreakdown,
  MissionProgress,
  RunGrade,
} from "@/types/progression";

const clamp = (value: number, minimum: number, maximum: number) => Math.max(minimum, Math.min(maximum, value));

export const defaultCampaignProgress = (): CampaignProgress => ({
  unlockedTableIds: [campaignTables[0]!.id],
  completedTableIds: [],
  tableProgress: {},
  completedMissionIds: [],
  totalMasteryScore: 0,
  totalCampaignRuns: 0,
  updatedAt: new Date(0).toISOString(),
});

export function chooseMission(seed: string) {
  const random = seededRandom(`${seed}:mission`);
  return runMissions[Math.floor(random() * runMissions.length)]!;
}

export function createCampaignRun(table: CampaignTable, seed: string, startedAt = new Date().toISOString()): CampaignRun {
  const mission = chooseMission(seed);
  return {
    id: `${table.id}-${seed}`,
    tableId: table.id,
    status: "active",
    active: true,
    startingBankroll: table.startingBankroll,
    bankroll: table.startingBankroll,
    handNumber: 1,
    handsPlayed: 0,
    streak: 0,
    bestStreak: 0,
    correct: 0,
    decisions: 0,
    difficulty: table.engineDifficulty,
    largestPotWon: 0,
    largestPotLost: 0,
    objective: {
      tableId: table.id,
      bankrollTarget: table.targetBankroll,
      accuracyTarget: table.requiredAccuracy,
      minimumHands: table.minimumHands,
      maximumHands: table.maximumHands,
    },
    mission: { missionId: mission.id, current: 0, target: mission.target, completed: false },
    decisionHistory: [],
    decisionRatingCounts: { Optimal: 0, Strong: 0, Acceptable: 0, Questionable: 0, Poor: 0 },
    decisionScoreTotal: 0,
    strongDecisionStreak: 0,
    bestStrongDecisionStreak: 0,
    allInActions: 0,
    fellBelowHalf: false,
    recoveredBankroll: false,
    startedAt,
    seed,
  };
}

export function isCampaignRun(run: unknown): run is CampaignRun {
  return Boolean(run && typeof run === "object" && "tableId" in run && "objective" in run && "mission" in run);
}

function advanceMissionForDecision(
  progress: MissionProgress,
  record: CampaignDecisionRecord,
  nextStrongStreak: number,
): MissionProgress {
  if (progress.completed || progress.failed) return progress;
  const mission = missionById[progress.missionId];
  if (!mission) return progress;
  const decision = record.review.decision;
  const correct = isCorrectDecision(decision);
  let increment = 0;
  let failed = false;

  switch (mission.criterion) {
    case "correct-fold":
      increment = correct && decision.selectedAction === "fold" ? 1 : 0;
      break;
    case "correct-call":
      increment = correct && decision.selectedAction === "call" ? 1 : 0;
      break;
    case "correct-value-bet":
      increment = correct && decision.selectedAction === "raise" && decision.concepts.includes("Value Betting") ? 1 : 0;
      break;
    case "avoid-station-bluff":
      failed = record.opponentId === "station"
        && decision.selectedAction === "raise"
        && !decision.strategicallyValid;
      break;
    case "river-fold":
      increment = correct && record.street === "river" && decision.selectedAction === "fold" ? 1 : 0;
      break;
    case "short-stack-shove":
      increment = correct
        && decision.selectedAction === "all-in"
        && record.review.playerStack / Math.max(record.review.pot, 1) <= 1.5 ? 1 : 0;
      break;
    case "correct-vs-opponent":
      increment = correct && record.opponentId === mission.opponentId ? 1 : 0;
      break;
    case "strong-streak":
      return completeMission({ ...progress, current: Math.max(progress.current, nextStrongStreak) });
    case "drawing-hand":
      increment = correct && decision.concepts.some((concept) => ["Equity", "Pot Odds", "Equity Denial"].includes(concept)) ? 1 : 0;
      break;
    case "no-poor-river":
      failed = record.street === "river" && decision.rating === "Poor";
      break;
    default:
      break;
  }

  return completeMission({
    ...progress,
    current: progress.current + increment,
    failed: failed || progress.failed,
  });
}

function completeMission(progress: MissionProgress): MissionProgress {
  if (progress.failed || progress.completed || progress.current < progress.target) return progress;
  return { ...progress, current: progress.target, completed: true, completedAt: new Date().toISOString() };
}

export function recordCampaignDecision(
  run: CampaignRun,
  review: StreetDecisionReview,
  opponentId: OpponentKind,
  category: string,
  decisionTimeMs: number,
): CampaignRun {
  const correct = isCorrectDecision(review.decision);
  const strong = isStrongDecision(review.decision);
  const streak = correct ? run.streak + 1 : 0;
  const strongStreak = strong ? run.strongDecisionStreak + 1 : 0;
  const record: CampaignDecisionRecord = {
    handNumber: run.handNumber,
    opponentId,
    category,
    street: review.street,
    review,
    decisionTimeMs,
  };
  return {
    ...run,
    decisions: run.decisions + 1,
    correct: run.correct + (correct ? 1 : 0),
    streak,
    bestStreak: Math.max(run.bestStreak, streak),
    strongDecisionStreak: strongStreak,
    bestStrongDecisionStreak: Math.max(run.bestStrongDecisionStreak, strongStreak),
    allInActions: run.allInActions + (review.decision.selectedAction === "all-in" ? 1 : 0),
    decisionHistory: [...run.decisionHistory, record],
    decisionScoreTotal: run.decisionScoreTotal + review.decision.score,
    decisionRatingCounts: {
      ...run.decisionRatingCounts,
      [review.decision.rating]: run.decisionRatingCounts[review.decision.rating] + 1,
    },
    mission: advanceMissionForDecision(run.mission, record, strongStreak),
  };
}

function updateHandMission(run: CampaignRun, result: HandResult): MissionProgress {
  const mission = missionById[run.mission.missionId];
  if (!mission || run.mission.completed || run.mission.failed) return run.mission;
  let progress = run.mission;
  if (mission.criterion === "no-poor-hands") {
    const clean = !(result.streetReviews ?? []).some((review) => review.decision.rating === "Poor");
    progress = completeMission({ ...progress, current: progress.current + (clean ? 1 : 0) });
  }
  if (mission.criterion === "accuracy-after-hands" && run.handsPlayed + 1 >= 10) {
    const accuracy = calculateAccuracy(run.correct, run.decisions);
    progress = completeMission({ ...progress, current: accuracy >= 70 ? mission.target : progress.current });
  }
  if (mission.criterion === "bankroll-recovery" && run.recoveredBankroll) {
    progress = completeMission({ ...progress, current: 1 });
  }
  return progress;
}

export function evaluateCampaignStatus(run: CampaignRun): CampaignRunStatus {
  const accuracy = calculateAccuracy(run.correct, run.decisions, 0);
  if (run.bankroll <= 0) return "failed";
  if (
    run.handsPlayed >= run.objective.minimumHands
    && run.bankroll >= run.objective.bankrollTarget
    && accuracy >= run.objective.accuracyTarget
    && run.handsPlayed <= run.objective.maximumHands
  ) return "cleared";
  if (run.handsPlayed >= run.objective.maximumHands) return "failed";
  return "active";
}

export function completeCampaignHand(run: CampaignRun, result: HandResult): CampaignRun {
  const handsPlayed = run.handsPlayed + 1;
  const fellBelowHalf = run.fellBelowHalf || result.bankrollAfter < run.startingBankroll * 0.5;
  const recoveredBankroll = run.recoveredBankroll || (fellBelowHalf && result.bankrollAfter >= run.startingBankroll);
  let next: CampaignRun = {
    ...run,
    bankroll: result.bankrollAfter,
    handsPlayed,
    largestPotWon: result.delta > 0 ? Math.max(run.largestPotWon, result.potAwarded) : run.largestPotWon,
    largestPotLost: result.delta < 0 ? Math.max(run.largestPotLost, Math.abs(result.delta)) : run.largestPotLost,
    fellBelowHalf,
    recoveredBankroll,
    lastHand: result,
  };
  next = { ...next, mission: updateHandMission(next, result) };
  const status = evaluateCampaignStatus(next);
  if (status !== "active" && missionById[next.mission.missionId]?.criterion === "limit-all-in" && next.allInActions <= 2) {
    next = { ...next, mission: completeMission({ ...next.mission, current: 1 }) };
  }
  if (status !== "active" && missionById[next.mission.missionId]?.criterion === "no-poor-river" && !next.mission.failed) {
    next = { ...next, mission: completeMission({ ...next.mission, current: 1 }) };
  }
  return status === "active" ? next : finalizeCampaignRun({ ...next, status, active: false });
}

export function calculateMasteryScore(input: {
  averageDecisionScore: number;
  difficultyMultiplier: number;
  bestStrongDecisionStreak: number;
  startingBankroll: number;
  endingBankroll: number;
  targetBankroll: number;
  missionBonus?: number;
}): MasteryScoreBreakdown {
  const decisionPoints = Math.round(clamp(input.averageDecisionScore, 0, 100) / 100 * 6_000);
  const difficultyPoints = Math.round(clamp(input.difficultyMultiplier, 0, 1) * 2_000);
  const streakPoints = Math.round(clamp(input.bestStrongDecisionStreak / 10, 0, 1) * 1_000);
  const bankrollRange = Math.max(1, input.targetBankroll - input.startingBankroll);
  const bankrollPerformance = clamp((input.endingBankroll - input.startingBankroll) / bankrollRange, 0, 1);
  const bankrollPoints = Math.round(bankrollPerformance * 1_000);
  const missionBonus = clamp(input.missionBonus ?? 0, 0, 400);
  return {
    averageDecisionScore: Math.round(clamp(input.averageDecisionScore, 0, 100)),
    decisionPoints,
    difficultyPoints,
    streakPoints,
    bankrollPoints,
    missionBonus,
    total: decisionPoints + difficultyPoints + streakPoints + bankrollPoints + missionBonus,
  };
}

export function gradeForMastery(score: number): RunGrade {
  if (score >= 9_000) return "S";
  if (score >= 8_000) return "A";
  if (score >= 7_000) return "B";
  if (score >= 6_000) return "C";
  if (score >= 5_000) return "D";
  return "F";
}

export function finalizeCampaignRun(run: CampaignRun, status: CampaignRunStatus = run.status): CampaignRun {
  const table = campaignTableById[run.tableId] ?? campaignTables[0]!;
  const mission = missionById[run.mission.missionId];
  const mastery = calculateMasteryScore({
    averageDecisionScore: run.decisions ? run.decisionScoreTotal / run.decisions : 0,
    difficultyMultiplier: table.difficultyMultiplier,
    bestStrongDecisionStreak: run.bestStrongDecisionStreak,
    startingBankroll: run.startingBankroll,
    endingBankroll: run.bankroll,
    targetBankroll: run.objective.bankrollTarget,
    missionBonus: run.mission.completed ? mission?.masteryBonus : 0,
  });
  return {
    ...run,
    active: false,
    status,
    endedAt: new Date().toISOString(),
    mastery,
    grade: gradeForMastery(mastery.total),
  };
}

export function objectiveStatusMessage(run: CampaignRun): string {
  const accuracy = calculateAccuracy(run.correct, run.decisions);
  const handsLeft = run.objective.maximumHands - run.handsPlayed;
  if (run.status === "cleared") return "Table cleared.";
  if (run.status === "failed") return "Table failed.";
  if (run.bankroll >= run.objective.bankrollTarget && run.handsPlayed < run.objective.minimumHands) {
    return `Bankroll target reached. Maintain your accuracy until Hand ${run.objective.minimumHands}.`;
  }
  if (run.handsPlayed >= run.objective.minimumHands && accuracy >= run.objective.accuracyTarget && run.bankroll < run.objective.bankrollTarget) {
    return "Accuracy target secured. Build your bankroll.";
  }
  if (run.decisions === 0) return "On Pace";
  if (handsLeft <= 5) return "Final Five Hands";
  if (accuracy < run.objective.accuracyTarget) return "Accuracy at Risk";
  const expectedBankroll = run.startingBankroll
    + (run.objective.bankrollTarget - run.startingBankroll) * (run.handsPlayed / run.objective.maximumHands);
  return run.bankroll < expectedBankroll ? "Bankroll Behind Pace" : "On Pace";
}

export function applyCompletedRunToProgress(progress: CampaignProgress, run: CampaignRun): CampaignProgress {
  const previous = progress.tableProgress[run.tableId] ?? {
    attempts: 0,
    completions: 0,
    bestMasteryScore: 0,
    bestAccuracy: 0,
    bestEndingBankroll: 0,
  };
  const accuracy = calculateAccuracy(run.correct, run.decisions, 0);
  const completed = run.status === "cleared";
  const nextTable = campaignTables.find((item) => item.unlockAfter === run.tableId);
  const unlocked = new Set(progress.unlockedTableIds);
  if (completed && nextTable) unlocked.add(nextTable.id);
  const completedTables = new Set(progress.completedTableIds);
  if (completed) completedTables.add(run.tableId);
  const completedMissions = new Set(progress.completedMissionIds);
  if (run.mission.completed) completedMissions.add(run.mission.missionId);
  return {
    ...progress,
    unlockedTableIds: [...unlocked],
    completedTableIds: [...completedTables],
    completedMissionIds: [...completedMissions],
    totalMasteryScore: progress.totalMasteryScore + (run.mastery?.total ?? 0),
    totalCampaignRuns: progress.totalCampaignRuns + 1,
    tableProgress: {
      ...progress.tableProgress,
      [run.tableId]: {
        attempts: previous.attempts + 1,
        completions: previous.completions + (completed ? 1 : 0),
        bestMasteryScore: Math.max(previous.bestMasteryScore, run.mastery?.total ?? 0),
        bestAccuracy: Math.max(previous.bestAccuracy, accuracy),
        bestEndingBankroll: Math.max(previous.bestEndingBankroll, run.bankroll),
        bestGrade: previous.bestMasteryScore > (run.mastery?.total ?? 0) ? previous.bestGrade : run.grade,
      },
    },
    updatedAt: new Date().toISOString(),
  };
}
