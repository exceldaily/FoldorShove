import { hasDuplicateCards } from "./deck";
import type { Scenario } from "@/types/poker";

const streetCards = { preflop: 0, flop: 3, turn: 4, river: 5 };

export function validateScenario(scenario: Scenario): string[] {
  const errors: string[] = [];
  if (hasDuplicateCards([...scenario.playerCards, ...scenario.communityCards])) errors.push("duplicate visible cards");
  if (scenario.playerStack <= 0 || scenario.opponentStack <= 0) errors.push("invalid stack");
  if (scenario.pot < 0 || scenario.toCall < 0) errors.push("invalid pot or call amount");
  if (scenario.communityCards.length !== streetCards[scenario.street]) errors.push("invalid card count for street");
  if (!scenario.availableActions.length) errors.push("no legal actions");
  if (!scenario.explanation.trim()) errors.push("missing explanation");
  const recommended = Object.entries(scenario.actionScores).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0]?.[0];
  if (!recommended || !scenario.availableActions.includes(recommended as never)) errors.push("invalid recommended action");
  for (const hand of scenario.possibleHands) {
    if (hasDuplicateCards([...scenario.playerCards, ...scenario.communityCards, ...hand.cards])) {
      errors.push(`impossible opponent hand: ${hand.label}`);
    }
  }
  return errors;
}

export function validateScenarios(scenarios: Scenario[]): void {
  const failures = scenarios.flatMap((scenario) =>
    validateScenario(scenario).map((error) => `${scenario.id}: ${error}`),
  );
  if (failures.length) throw new Error(`Scenario validation failed:\n${failures.join("\n")}`);
}
