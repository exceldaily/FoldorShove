import { botById } from "@/data/botProfiles";
import type { HandResult, PlayerAction, Scenario } from "@/types/poker";
import { compareHandValues, evaluateSeven } from "./handEvaluator";
import { evaluateDecision } from "./decisionEngine";
import { completeBoard, selectOpponentHand } from "./scenarioGenerator";
import { seededRandom } from "./rng";

export function resolveDecision(
  scenario: Scenario,
  selectedAction: PlayerAction,
  seed: string,
  bankroll: number,
  raiseAmount?: number,
): HandResult {
  const decision = evaluateDecision(scenario, selectedAction);
  const opponent = selectOpponentHand(scenario, seed);
  const board = completeBoard(scenario, opponent, seed);
  const playerHand = evaluateSeven([...scenario.playerCards, ...board]);
  const opponentHand = evaluateSeven([...opponent.cards, ...board]);
  const comparison = compareHandValues(playerHand, opponentHand);
  const random = seededRandom(`${seed}:response`);
  const bot = botById[scenario.botId];
  let opponentAction = "Shows down";
  let winner: HandResult["winner"] = comparison > 0 ? "player" : comparison < 0 ? "opponent" : "tie";
  let wager = scenario.toCall;
  const aggressive = selectedAction === "raise" || selectedAction === "all-in";
  if (aggressive) {
    wager = Math.min(raiseAmount ?? (selectedAction === "all-in" ? scenario.playerStack : Math.max(scenario.toCall * 3, Math.round(scenario.pot * 0.66))), scenario.playerStack);
    const foldChance = Math.max(0.08, Math.min(0.78, (bot.tightness - bot.callingTendency + 65) / 130));
    if (random() < foldChance) {
      opponentAction = "Folds to pressure";
      winner = "player";
    } else {
      opponentAction = selectedAction === "all-in" ? "Calls all in" : "Calls the raise";
    }
  } else if (selectedAction === "fold") {
    opponentAction = "Wins without showdown";
    winner = "opponent";
    wager = 0;
  } else if (selectedAction === "check") {
    opponentAction = random() < bot.aggression / 140 ? "Checks back" : "Takes the free showdown";
    wager = 0;
  } else {
    opponentAction = "Calls complete — showdown";
  }
  const potAwarded = aggressive ? scenario.pot + wager * 2 : scenario.pot + scenario.toCall * 2;
  const delta = selectedAction === "fold"
    ? 0
    : winner === "tie"
      ? 0
      : winner === "player"
        ? Math.max(scenario.pot, potAwarded - wager)
        : -wager;
  return {
    scenarioId: scenario.id,
    seed,
    decision,
    opponentCards: opponent.cards,
    opponentAction,
    board,
    playerHand,
    opponentHand,
    winner,
    delta,
    potAwarded,
    bankrollAfter: Math.max(0, bankroll + delta),
    playedAt: new Date().toISOString(),
  };
}
