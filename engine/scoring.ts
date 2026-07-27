import type { DecisionEvaluation, DecisionRating, StreetDecisionReview } from "@/types/poker";

export function isStrategicallyValid(
  score: number,
  actionScores: DecisionEvaluation["actionScores"],
): boolean {
  const bestScore = Math.max(0, ...Object.values(actionScores).filter((value): value is number => value !== undefined));
  return score >= 55 && bestScore - score <= 25;
}

export function isCorrectDecision(decision: Pick<DecisionEvaluation, "rating" | "strategicallyValid">): boolean {
  return decision.rating === "Optimal"
    || decision.rating === "Strong"
    || (decision.rating === "Acceptable" && decision.strategicallyValid);
}

export function isStrongDecision(decision: Pick<DecisionEvaluation, "rating">): boolean {
  return decision.rating === "Optimal" || decision.rating === "Strong";
}

export function calculateAccuracy(correct: number, decisions: number, emptyValue = 100): number {
  return decisions > 0 ? Math.round((correct / decisions) * 100) : emptyValue;
}

export function accuracyFromReviews(reviews: StreetDecisionReview[], emptyValue = 100): number {
  return calculateAccuracy(reviews.filter((review) => isCorrectDecision(review.decision)).length, reviews.length, emptyValue);
}

export function ratingDistribution(reviews: StreetDecisionReview[]): Record<DecisionRating, number> {
  const distribution: Record<DecisionRating, number> = {
    Optimal: 0,
    Strong: 0,
    Acceptable: 0,
    Questionable: 0,
    Poor: 0,
  };
  reviews.forEach((review) => {
    distribution[review.decision.rating] += 1;
  });
  return distribution;
}
