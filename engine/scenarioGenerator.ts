import { cardKey, shuffleDeck, SUITS } from "./deck";
import { pickSeeded, seededRandom } from "./rng";
import { scenarios } from "@/data/scenarios";
import type { Difficulty, OpponentKind, Scenario, WeightedHand } from "@/types/poker";

export interface ScenarioFilters {
  difficulty?: Difficulty;
  street?: Scenario["street"];
  category?: string;
  botId?: OpponentKind;
}

function materializeScenario(scenario: Scenario, seed: string): Scenario {
  const random = seededRandom(`${seed}:suit-variation`);
  const shuffledSuits = [...SUITS];
  for (let index = shuffledSuits.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [shuffledSuits[index], shuffledSuits[swap]] = [shuffledSuits[swap]!, shuffledSuits[index]!];
  }
  const suitMap = Object.fromEntries(SUITS.map((suit, index) => [suit, shuffledSuits[index]!])) as Record<(typeof SUITS)[number], (typeof SUITS)[number]>;
  const remap = (card: Scenario["playerCards"][number]) => ({ ...card, suit: suitMap[card.suit] });
  return {
    ...scenario,
    playerCards: scenario.playerCards.map(remap) as Scenario["playerCards"],
    communityCards: scenario.communityCards.map(remap),
    possibleHands: scenario.possibleHands.map((hand) => ({
      ...hand,
      cards: hand.cards.map(remap) as typeof hand.cards,
    })),
  };
}

export function selectScenario(seed: string, filters: ScenarioFilters = {}): Scenario {
  const pool = scenarios.filter((scenario) =>
    (!filters.difficulty || scenario.difficulty === filters.difficulty)
    && (!filters.street || scenario.street === filters.street)
    && (!filters.category || scenario.category === filters.category)
    && (!filters.botId || scenario.botId === filters.botId)
  );
  return materializeScenario(pickSeeded(pool.length ? pool : scenarios, seededRandom(seed)), seed);
}

export function visibleCardSignature(scenario: Scenario): string {
  return [...scenario.playerCards, ...scenario.communityCards].map(cardKey).join("|");
}

export function nextDistinctScenarioSeed(
  mode: string,
  handNumber: number,
  previous: Scenario,
  filters: ScenarioFilters,
): string {
  const previousSignature = visibleCardSignature(previous);
  for (let nonce = 0; nonce < 40; nonce += 1) {
    const candidate = `${mode}-hand-${handNumber}-${previous.id}-${nonce}`;
    if (visibleCardSignature(selectScenario(candidate, filters)) !== previousSignature) return candidate;
  }
  return `${mode}-hand-${handNumber}-${previous.id}-fallback`;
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
