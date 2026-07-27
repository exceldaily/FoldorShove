import { isCorrectDecision, isStrongDecision } from "@/engine/scoring";
import type { HandResult, OpponentKind } from "@/types/poker";
import type { OpponentMastery, OpponentMasteryRank } from "@/types/progression";

export function masteryRank(hands: number, accuracy: number): OpponentMasteryRank {
  if (hands >= 300 && accuracy >= 85) return "Master";
  if (hands >= 200 && accuracy >= 80) return "Platinum";
  if (hands >= 100 && accuracy >= 74) return "Gold";
  if (hands >= 50 && accuracy >= 68) return "Silver";
  if (hands >= 20 && accuracy >= 60) return "Bronze";
  return "Unranked";
}

export function emptyOpponentMastery(opponentId: OpponentKind): OpponentMastery {
  return {
    opponentId,
    handsPlayed: 0,
    decisions: 0,
    correctDecisions: 0,
    decisionScoreTotal: 0,
    masteryScore: 0,
    bestStreak: 0,
    currentStreak: 0,
    mistakeCounts: {},
    badges: [],
    rank: "Unranked",
  };
}

export function updateOpponentMastery(previous: OpponentMastery, result: HandResult): OpponentMastery {
  const reviews = result.streetReviews ?? [];
  let correctDecisions = previous.correctDecisions;
  let decisionScoreTotal = previous.decisionScoreTotal;
  let currentStreak = previous.currentStreak;
  let bestStreak = previous.bestStreak;
  const mistakeCounts = { ...previous.mistakeCounts };
  reviews.forEach((review) => {
    const correct = isCorrectDecision(review.decision);
    correctDecisions += correct ? 1 : 0;
    decisionScoreTotal += review.decision.score;
    currentStreak = isStrongDecision(review.decision) ? currentStreak + 1 : 0;
    bestStreak = Math.max(bestStreak, currentStreak);
    if (!correct) {
      const mistake = review.decision.concepts[0] ?? review.street;
      mistakeCounts[mistake] = (mistakeCounts[mistake] ?? 0) + 1;
    }
  });
  const handsPlayed = previous.handsPlayed + 1;
  const decisions = previous.decisions + reviews.length;
  const accuracy = decisions ? Math.round(correctDecisions / decisions * 100) : 0;
  const average = decisions ? decisionScoreTotal / decisions : 0;
  const rank = masteryRank(handsPlayed, accuracy);
  const badges = new Set(previous.badges);
  if (handsPlayed >= 20) badges.add("Twenty Hands");
  if (accuracy >= 75 && handsPlayed >= 50) badges.add("Reliable Read");
  if (bestStreak >= 10) badges.add("Ten Strong");
  return {
    ...previous,
    handsPlayed,
    decisions,
    correctDecisions,
    decisionScoreTotal,
    masteryScore: Math.round(average * Math.min(100, handsPlayed) + bestStreak * 25),
    currentStreak,
    bestStreak,
    mistakeCounts,
    badges: [...badges],
    rank,
  };
}
