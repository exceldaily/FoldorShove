import { cardKey, shuffleDeck } from "./deck";
import { pickSeeded, seededRandom } from "./rng";
import { scenarios } from "@/data/scenarios";
import type { Difficulty, OpponentKind, Scenario, WeightedHand } from "@/types/poker";

export interface ScenarioFilters {
  difficulty?: Difficulty;
  street?: Scenario["street"];
  category?: string;
  botId?: OpponentKind;
}

export function selectScenario(seed: string, filters: ScenarioFilters = {}): Scenario {
  const pool = scenarios.filter((scenario) =>
    (!filters.difficulty || scenario.difficulty === filters.difficulty)
    && (!filters.street || scenario.street === filters.street)
    && (!filters.category || scenario.category === filters.category)
    && (!filters.botId || scenario.botId === filters.botId)
  );
  return pickSeeded(pool.length ? pool : scenarios, seededRandom(seed));
}

export function selectOpponentHand(scenario: Scenario, seed: string): WeightedHand {
  const random = seededRandom(`${seed}:opponent`);
  const visible = new Set([...scenario.playerCards, ...scenario.communityCards].map(cardKey));
  const hands = scenario.possibleHands.filter((hand) => hand.cards.every((card) => !visible.has(cardKey(card))));
  const total = hands.reduce((sum, hand) => sum + hand.weight, 0);
  let target = random() * total;
  for (const hand of hands) {
    target -= hand.weight;
    if (target <= 0) return hand;
  }
  return hands[0]!;
}

export function completeBoard(scenario: Scenario, opponent: WeightedHand, seed: string) {
  const excluded = [...scenario.playerCards, ...scenario.communityCards, ...opponent.cards];
  return [...scenario.communityCards, ...shuffleDeck(`${seed}:board`, excluded).slice(0, 5 - scenario.communityCards.length)];
}

export function dailySeed(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
