import type { DecisionEvaluation, DecisionRating, PlayerAction, Scenario } from "@/types/poker";
import { isStrategicallyValid } from "./scoring";

export function ratingForScore(score: number): DecisionRating {
  if (score >= 90) return "Optimal";
  if (score >= 75) return "Strong";
  if (score >= 55) return "Acceptable";
  if (score >= 30) return "Questionable";
  return "Poor";
}

export function requiredEquity(pot: number, toCall: number): number {
  if (toCall <= 0) return 0;
  return toCall / (pot + toCall + toCall);
}

export function scenarioRequiredEquity(scenario: Pick<Scenario, "pot" | "toCall" | "potIncludesOutstandingBet">): number {
  if (scenario.toCall <= 0) return 0;
  return scenario.toCall / (scenario.pot + scenario.toCall + (scenario.potIncludesOutstandingBet ? 0 : scenario.toCall));
}

export function recommendedAction(scenario: Scenario): PlayerAction {
  return (Object.entries(scenario.actionScores) as [PlayerAction, number][])
    .sort((a, b) => b[1] - a[1])[0]![0];
}

export function evaluateDecision(scenario: Scenario, selectedAction: PlayerAction): DecisionEvaluation {
  const score = scenario.actionScores[selectedAction] ?? 0;
  return {
    selectedAction,
    recommendedAction: recommendedAction(scenario),
    score,
    rating: ratingForScore(score),
    actionScores: scenario.actionScores,
    explanation: scenario.explanation,
    concepts: scenario.concepts,
    requiredEquity: scenarioRequiredEquity(scenario),
    estimatedEquity: scenario.equity,
    strategicallyValid: isStrategicallyValid(score, scenario.actionScores),
  };
}
