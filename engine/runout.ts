import type { Card, HandResult, PokerStreet, Scenario } from "@/types/poker";

export interface RunoutStage {
  board: Card[];
  street: PokerStreet;
  label: string;
  revealOpponent: boolean;
}

const streetForBoard = (length: number): PokerStreet => {
  if (length >= 5) return "river";
  if (length === 4) return "turn";
  if (length === 3) return "flop";
  return "preflop";
};

export function buildRunoutStages(scenario: Scenario, result: HandResult): RunoutStage[] {
  if (result.decision.selectedAction === "fold") {
    return [{
      board: scenario.communityCards,
      street: scenario.street,
      label: "You fold. The hand is over.",
      revealOpponent: false,
    }];
  }
  if (result.winner === "player" && result.opponentAction.toLowerCase().includes("fold")) {
    return [{
      board: scenario.communityCards,
      street: scenario.street,
      label: "Opponent folds. You take the pot.",
      revealOpponent: false,
    }];
  }
  const stages: RunoutStage[] = [];
  if (scenario.communityCards.length < 3) {
    stages.push({ board: result.board.slice(0, 3), street: "flop", label: "Dealing the flop", revealOpponent: false });
  }
  if (scenario.communityCards.length < 4) {
    stages.push({ board: result.board.slice(0, 4), street: "turn", label: "The turn", revealOpponent: false });
  }
  if (scenario.communityCards.length < 5) {
    stages.push({ board: result.board.slice(0, 5), street: "river", label: "The river", revealOpponent: false });
  }
  stages.push({
    board: result.board,
    street: streetForBoard(result.board.length),
    label: result.winner === "tie"
      ? `Showdown — split pot with ${result.playerHand.description}`
      : result.winner === "player"
        ? `Showdown — your ${result.playerHand.description} wins`
        : `Showdown — opponent's ${result.opponentHand.description} wins`,
    revealOpponent: true,
  });
  return stages;
}
