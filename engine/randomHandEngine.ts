import { botById, botProfiles } from "@/data/botProfiles";
import type {
  BettingAction,
  Card,
  DecisionEvaluation,
  Difficulty,
  HandResult,
  OpponentKind,
  PlayerAction,
  PokerStreet,
  Scenario,
  StreetDecisionReview,
} from "@/types/poker";
import { compareHandValues, evaluateSeven } from "./handEvaluator";
import { ratingForScore, scenarioRequiredEquity } from "./decisionEngine";
import { isStrategicallyValid } from "./scoring";
import { shuffleDeck } from "./deck";
import { pickSeeded, seededRandom } from "./rng";

const streets: PokerStreet[] = ["preflop", "flop", "turn", "river"];
const boardCount: Record<PokerStreet, number> = { preflop: 0, flop: 3, turn: 4, river: 5 };
const rankValue: Record<Card["rank"], number> = {
  "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8,
  "9": 9, T: 10, J: 11, Q: 12, K: 13, A: 14,
};

export interface RandomHandOptions {
  bankroll: number;
  difficulty: Difficulty;
  botId?: OpponentKind;
  startStreet?: PokerStreet;
  category?: string;
}

export interface RandomHandState {
  scenario: Scenario;
  opponentCards: [Card, Card];
  fullBoard: Card[];
  initialPlayerStack: number;
  playerCommitted: number;
  opponentCommitted: number;
  decisions: StreetDecisionReview[];
}

export type RandomActionOutcome =
  | { kind: "continue"; hand: RandomHandState; label: string }
  | { kind: "complete"; hand: RandomHandState; result: HandResult; label: string };

const clamp = (value: number, minimum = 0, maximum = 100) => Math.max(minimum, Math.min(maximum, Math.round(value)));
const nextStreet = (street: PokerStreet): PokerStreet | null => streets[streets.indexOf(street) + 1] ?? null;
const roundBet = (value: number, blind: number) => Math.max(blind, Math.round(value / Math.max(25, blind / 2)) * Math.max(25, blind / 2));
const blindValues = (blinds: string) => blinds.split("/").map((value) => Number(value.trim())) as [number, number];

function handCategory(cards: [Card, Card], board: Card[]): string {
  if (!board.length) {
    const [first, second] = cards;
    if (first.rank === second.rank) return "Pocket pairs";
    const high = Math.max(rankValue[first.rank], rankValue[second.rank]);
    const low = Math.min(rankValue[first.rank], rankValue[second.rank]);
    if (first.suit === second.suit && high - low <= 2) return "Suited connectors";
    if (high >= 11 && low >= 10) return "Broadway cards";
    if (first.suit === second.suit) return "Suited hands";
    return "Preflop ranges";
  }
  const made = evaluateSeven([...cards, ...board]);
  return made.category === "High Card" ? "Unmade hands" : made.category;
}

function boardTexture(board: Card[]): string {
  if (!board.length) return "Fresh shuffled deal";
  const suits = new Map<string, number>();
  const ranks = new Map<string, number>();
  board.forEach((card) => {
    suits.set(card.suit, (suits.get(card.suit) ?? 0) + 1);
    ranks.set(card.rank, (ranks.get(card.rank) ?? 0) + 1);
  });
  const maxSuit = Math.max(...suits.values());
  const paired = [...ranks.values()].some((count) => count > 1);
  const values = [...new Set(board.map((card) => rankValue[card.rank]))].sort((a, b) => a - b);
  const connected = values.some((value, index) => index >= 2 && value - values[index - 2]! <= 4);
  const details = [
    paired ? "paired" : null,
    maxSuit >= 3 ? "three-flush" : maxSuit === 2 ? "two-tone" : "rainbow",
    connected ? "connected" : "disconnected",
  ].filter(Boolean);
  return details.map((detail) => `${detail![0]!.toUpperCase()}${detail!.slice(1)}`).join(", ");
}

export function estimateEquity(
  playerCards: [Card, Card],
  opponentCards: [Card, Card],
  visibleBoard: Card[],
  seed: string,
  samples = 72,
): number {
  let points = 0;
  for (let index = 0; index < samples; index += 1) {
    const missing = 5 - visibleBoard.length;
    const runout = shuffleDeck(
      `${seed}:equity:${index}`,
      [...playerCards, ...opponentCards, ...visibleBoard],
    ).slice(0, missing);
    const board = [...visibleBoard, ...runout];
    const player = evaluateSeven([...playerCards, ...board]);
    const opponent = evaluateSeven([...opponentCards, ...board]);
    const comparison = compareHandValues(player, opponent);
    points += comparison > 0 ? 1 : comparison === 0 ? 0.5 : 0;
  }
  return points / samples;
}

function legalActions(toCall: number, stack: number, bigBlind: number): PlayerAction[] {
  if (toCall > 0) {
    const actions: PlayerAction[] = ["fold", "call"];
    if (stack > toCall + bigBlind) actions.push("raise");
    if (stack > 0) actions.push("all-in");
    return actions;
  }
  const actions: PlayerAction[] = ["check"];
  if (stack > bigBlind) actions.push("raise");
  if (stack > 0) actions.push("all-in");
  return actions;
}

function scoreActions(
  available: PlayerAction[],
  equity: number,
  pot: number,
  toCall: number,
  stack: number,
  botId: OpponentKind,
): Partial<Record<PlayerAction, number>> {
  const bot = botById[botId];
  const needed = toCall <= 0 ? 0 : toCall / (pot + toCall);
  const edge = equity - needed;
  const stackToPot = stack / Math.max(pot, 1);
  const scores: Partial<Record<PlayerAction, number>> = {};
  if (available.includes("fold")) scores.fold = clamp(58 - edge * 210);
  if (available.includes("call")) scores.call = clamp(58 + edge * 170 - Math.max(0, stackToPot - 5) * 2);
  if (available.includes("check")) scores.check = clamp(72 - Math.max(0, equity - 0.55) * 48 + (bot.aggression > 75 ? 6 : 0));
  if (available.includes("raise")) {
    const foldEquity = (bot.tightness - bot.callingTendency) * 0.18;
    scores.raise = clamp(42 + (equity - 0.42) * 115 + foldEquity + (toCall === 0 ? 8 : 0));
  }
  if (available.includes("all-in")) {
    scores["all-in"] = clamp(24 + (equity - 0.5) * 145 + (stackToPot <= 1.5 ? 22 : 0));
  }
  return scores;
}

function explanationFor(scenario: Scenario): { explanation: string; concepts: string[] } {
  const recommended = (Object.entries(scenario.actionScores) as [PlayerAction, number][])
    .sort((a, b) => b[1] - a[1])[0]![0];
  const equity = Math.round(scenario.equity * 100);
  const price = Math.round(scenarioRequiredEquity(scenario) * 100);
  if (recommended === "fold") {
    return {
      explanation: `The call needs about ${price}% equity, while this hand is estimated near ${equity}%. Folding protects the remaining stack from a price that is too steep.`,
      concepts: ["Pot Odds", "Range Discipline", "Stack Preservation"],
    };
  }
  if (recommended === "call") {
    return {
      explanation: `Calling needs about ${price}% equity and this hand is estimated near ${equity}%. The price supports continuing without inflating the pot unnecessarily.`,
      concepts: ["Pot Odds", "Equity", "Pot Control"],
    };
  }
  if (recommended === "check") {
    return {
      explanation: `Checking realizes the hand's estimated ${equity}% equity without forcing a larger pot. It also keeps weaker hands and bluffs in the opponent's range.`,
      concepts: ["Pot Control", "Showdown Value", "Range Protection"],
    };
  }
  if (recommended === "all-in") {
    return {
      explanation: `The effective stack is short relative to the pot and the hand has about ${equity}% estimated equity. Moving all in maximizes pressure and avoids awkward later decisions.`,
      concepts: ["Stack-to-Pot Ratio", "Fold Equity", "Commitment"],
    };
  }
  return {
    explanation: `${scenario.toCall > 0 ? "Raising" : "Betting"} builds value and denies free cards with about ${equity}% estimated equity. Size the bet so weaker hands can continue while draws pay to improve.`,
    concepts: ["Value Betting", "Bet Sizing", "Equity Denial"],
  };
}

function raiseSizes(pot: number, toCall: number, stack: number, bigBlind: number): number[] {
  const minimum = toCall > 0 ? toCall + Math.max(bigBlind, toCall) : Math.max(bigBlind, pot * 0.4);
  return [0.5, 0.75, 1, 1.5]
    .map((portion) => Math.min(stack, roundBet(Math.max(minimum, pot * portion + toCall), bigBlind)))
    .filter((value, index, values) => value > toCall && values.indexOf(value) === index);
}

function refreshScenario(hand: RandomHandState, seed: string): RandomHandState {
  const [, bigBlind] = blindValues(hand.scenario.blinds);
  const availableActions = legalActions(hand.scenario.toCall, hand.scenario.playerStack, bigBlind);
  const equity = estimateEquity(
    hand.scenario.playerCards,
    hand.opponentCards,
    hand.scenario.communityCards,
    `${seed}:${hand.scenario.street}:${hand.scenario.history.length}`,
  );
  const actionScores = scoreActions(
    availableActions,
    equity,
    hand.scenario.pot,
    hand.scenario.toCall,
    hand.scenario.playerStack,
    hand.scenario.botId,
  );
  const partial: Scenario = {
    ...hand.scenario,
    category: handCategory(hand.scenario.playerCards, hand.scenario.communityCards),
    texture: boardTexture(hand.scenario.communityCards),
    availableActions,
    actionScores,
    equity,
    raiseSizes: raiseSizes(hand.scenario.pot, hand.scenario.toCall, hand.scenario.playerStack, bigBlind),
    possibleHands: [{ cards: hand.opponentCards, weight: 1, label: "Generated opponent holding" }],
  };
  const guidance = explanationFor(partial);
  return { ...hand, scenario: { ...partial, ...guidance } };
}

function addOpponentOpeningAction(hand: RandomHandState, seed: string): RandomHandState {
  if (hand.scenario.playerPosition !== "Button" || hand.scenario.street === "preflop") return refreshScenario(hand, seed);
  const bot = botById[hand.scenario.botId];
  const random = seededRandom(`${seed}:lead:${hand.scenario.street}:${hand.scenario.history.length}`);
  const shouldBet = random() < 0.22 + bot.aggression / 170;
  if (!shouldBet || hand.scenario.opponentStack <= 0) {
    return refreshScenario({
      ...hand,
      scenario: {
        ...hand.scenario,
        history: [...hand.scenario.history, { actor: "Opponent", street: hand.scenario.street, action: "Check" }],
        toCall: 0,
      },
    }, seed);
  }
  const [, bigBlind] = blindValues(hand.scenario.blinds);
  const preferred = pickSeeded(bot.preferredBetSizes, random) / 100;
  const amount = Math.min(
    hand.scenario.opponentStack,
    hand.scenario.playerStack,
    roundBet(hand.scenario.pot * preferred, bigBlind),
  );
  return refreshScenario({
    ...hand,
    opponentCommitted: hand.opponentCommitted + amount,
    scenario: {
      ...hand.scenario,
      pot: hand.scenario.pot + amount,
      opponentStack: hand.scenario.opponentStack - amount,
      toCall: amount,
      history: [...hand.scenario.history, { actor: "Opponent", street: hand.scenario.street, action: "Bet", amount }],
    },
  }, seed);
}

function advanceStreet(hand: RandomHandState, seed: string): RandomHandState {
  const street = nextStreet(hand.scenario.street);
  if (!street) return hand;
  const advanced = {
    ...hand,
    scenario: {
      ...hand.scenario,
      street,
      communityCards: hand.fullBoard.slice(0, boardCount[street]),
      toCall: 0,
    },
  };
  return addOpponentOpeningAction(advanced, seed);
}

function evaluateCurrentDecision(scenario: Scenario, action: PlayerAction): DecisionEvaluation {
  const score = scenario.actionScores[action] ?? 0;
  const recommended = (Object.entries(scenario.actionScores) as [PlayerAction, number][])
    .sort((a, b) => b[1] - a[1])[0]![0];
  return {
    selectedAction: action,
    recommendedAction: recommended,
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

function buildStreetReview(
  scenario: Scenario,
  decision: DecisionEvaluation,
  sequence: number,
): StreetDecisionReview {
  return {
    sequence,
    street: scenario.street,
    board: [...scenario.communityCards],
    pot: scenario.pot,
    toCall: scenario.toCall,
    playerStack: scenario.playerStack,
    decision,
  };
}

function finishHand(
  hand: RandomHandState,
  review: StreetDecisionReview,
  seed: string,
  bankroll: number,
  winner: HandResult["winner"],
  opponentAction: string,
): RandomActionOutcome {
  const decision = review.decision;
  const playerHand = evaluateSeven([...hand.scenario.playerCards, ...hand.fullBoard]);
  const opponentHand = evaluateSeven([...hand.opponentCards, ...hand.fullBoard]);
  const potAwarded = winner === "player" ? hand.scenario.pot : winner === "tie" ? Math.floor(hand.scenario.pot / 2) : 0;
  const endingStack = hand.scenario.playerStack + potAwarded;
  const delta = endingStack - hand.initialPlayerStack;
  const decisions = [...hand.decisions, review];
  const averageScore = Math.round(decisions.reduce((sum, item) => sum + item.decision.score, 0) / decisions.length);
  const aggregateDecision: DecisionEvaluation = {
    ...decision,
    score: averageScore,
    rating: ratingForScore(averageScore),
    strategicallyValid: decisions.every((item) => item.decision.strategicallyValid),
    explanation: decisions.length > 1
      ? `Across ${decisions.length} street decisions, your average score was ${averageScore}/100. ${decision.explanation}`
      : decision.explanation,
  };
  const result: HandResult = {
    scenarioId: hand.scenario.id,
    seed,
    decision: aggregateDecision,
    opponentCards: hand.opponentCards,
    opponentAction,
    board: hand.fullBoard,
    playerHand,
    opponentHand,
    winner,
    delta,
    potAwarded,
    bankrollAfter: Math.max(0, bankroll + delta),
    playedAt: new Date().toISOString(),
    streetDecisions: decisions.length,
    streetReviews: decisions,
  };
  return {
    kind: "complete",
    hand: { ...hand, decisions },
    result,
    label: winner === "tie"
      ? `Showdown — split pot with ${playerHand.description}`
      : winner === "player"
        ? `${opponentAction === "Folds" ? "Opponent folds" : `Showdown — your ${playerHand.description} wins`}`
        : opponentAction === "Wins without showdown"
          ? "You fold. The opponent takes the pot."
          : `Showdown — opponent's ${opponentHand.description} wins`,
  };
}

function showdown(hand: RandomHandState, review: StreetDecisionReview, seed: string, bankroll: number, opponentAction: string) {
  const player = evaluateSeven([...hand.scenario.playerCards, ...hand.fullBoard]);
  const opponent = evaluateSeven([...hand.opponentCards, ...hand.fullBoard]);
  const comparison = compareHandValues(player, opponent);
  return finishHand(hand, review, seed, bankroll, comparison > 0 ? "player" : comparison < 0 ? "opponent" : "tie", opponentAction);
}

export function createRandomHand(seed: string, options: RandomHandOptions): RandomHandState {
  const random = seededRandom(`${seed}:setup`);
  const deck = shuffleDeck(`${seed}:deal`);
  const playerCards = deck.slice(0, 2) as [Card, Card];
  const opponentCards = deck.slice(2, 4) as [Card, Card];
  const fullBoard = deck.slice(4, 9);
  const preferredBigBlind = options.difficulty === "Expert"
    ? 300
    : options.difficulty === "Advanced"
      ? 200
      : options.difficulty === "Intermediate"
        ? 150
        : 100;
  const bigBlind = Math.max(1, Math.min(preferredBigBlind, Math.floor(options.bankroll / 10) || 1));
  const smallBlind = Math.max(1, Math.floor(bigBlind / 2));
  const playerPosition = random() < 0.5 ? "Button" : "Big Blind";
  const opponentPosition = playerPosition === "Button" ? "Big Blind" : "Button";
  const initialPlayerStack = Math.max(1, Math.min(options.bankroll, bigBlind * 50));
  const initialOpponentStack = Math.round(initialPlayerStack * (0.85 + random() * 0.3) / bigBlind) * bigBlind;
  const botId = options.botId ?? pickSeeded(botProfiles, random).id;
  const startStreet = options.startStreet ?? "preflop";
  let playerCommitted = playerPosition === "Button" ? smallBlind : bigBlind;
  let opponentCommitted = playerPosition === "Button" ? bigBlind : smallBlind;
  let playerStack = initialPlayerStack - playerCommitted;
  let opponentStack = initialOpponentStack - opponentCommitted;
  let pot = playerCommitted + opponentCommitted;
  const history: BettingAction[] = [
    { actor: playerPosition === "Button" ? "You" : "Opponent", street: "preflop", action: "Post small blind", amount: smallBlind },
    { actor: playerPosition === "Big Blind" ? "You" : "Opponent", street: "preflop", action: "Post big blind", amount: bigBlind },
  ];
  let toCall = bigBlind - smallBlind;

  if (playerPosition === "Big Blind") {
    const openTo = bigBlind * (random() < 0.55 ? 2.5 : 3);
    const added = openTo - smallBlind;
    opponentCommitted += added;
    opponentStack -= added;
    pot += added;
    toCall = openTo - bigBlind;
    history.push({ actor: "Opponent", street: "preflop", action: "Raise", amount: openTo });
  }

  if (startStreet !== "preflop") {
    const matchedPreflopTotal = Math.max(bigBlind * 2.5, playerCommitted, opponentCommitted);
    const playerPreflop = Math.max(0, matchedPreflopTotal - playerCommitted);
    const opponentPreflop = Math.max(0, matchedPreflopTotal - opponentCommitted);
    playerCommitted += playerPreflop;
    opponentCommitted += opponentPreflop;
    playerStack -= playerPreflop;
    opponentStack -= opponentPreflop;
    pot += playerPreflop + opponentPreflop;
    if (playerPreflop > 0) history.push({ actor: "You", street: "preflop", action: "Call", amount: playerPreflop });
    if (opponentPreflop > 0) history.push({ actor: "Opponent", street: "preflop", action: "Call", amount: opponentPreflop });
    toCall = 0;
    for (const street of ["flop", "turn"] as PokerStreet[]) {
      if (streets.indexOf(street) >= streets.indexOf(startStreet)) break;
      history.push(
        { actor: playerPosition === "Button" ? "Opponent" : "You", street, action: "Check" },
        { actor: playerPosition === "Button" ? "You" : "Opponent", street, action: "Check" },
      );
    }
  }

  const scenario: Scenario = {
    id: `random-${seed}`,
    category: options.category ?? "Random deal",
    difficulty: options.difficulty,
    street: startStreet,
    playerCards,
    communityCards: fullBoard.slice(0, boardCount[startStreet]),
    pot,
    playerStack,
    opponentStack,
    blinds: `${smallBlind} / ${bigBlind}`,
    playerPosition,
    opponentPosition,
    history,
    toCall,
    potIncludesOutstandingBet: true,
    availableActions: [],
    botId,
    opponentRange: `${botById[botId].name}: ${botById[botId].rangeAdjustment}`,
    possibleHands: [],
    actionScores: {},
    explanation: "",
    concepts: [],
    raiseSizes: [],
    equity: 0,
    texture: "",
  };
  const hand: RandomHandState = {
    scenario,
    opponentCards,
    fullBoard,
    initialPlayerStack,
    playerCommitted,
    opponentCommitted,
    decisions: [],
  };
  return startStreet === "preflop" ? refreshScenario(hand, seed) : addOpponentOpeningAction(hand, seed);
}

export function playRandomAction(
  hand: RandomHandState,
  action: PlayerAction,
  seed: string,
  bankroll: number,
  raiseAmount?: number,
): RandomActionOutcome {
  const scenario = hand.scenario;
  if (!scenario.availableActions.includes(action)) throw new Error(`Illegal ${action} action on ${scenario.street}.`);
  const decision = evaluateCurrentDecision(scenario, action);
  const review = buildStreetReview(scenario, decision, hand.decisions.length + 1);
  const [, bigBlind] = blindValues(scenario.blinds);
  const history = [...scenario.history];

  if (action === "fold") {
    history.push({ actor: "You", street: scenario.street, action: "Fold" });
    const folded = { ...hand, scenario: { ...scenario, history } };
    return finishHand(folded, review, seed, bankroll, "opponent", "Wins without showdown");
  }

  let playerStack = scenario.playerStack;
  let opponentStack = scenario.opponentStack;
  let playerCommitted = hand.playerCommitted;
  let opponentCommitted = hand.opponentCommitted;
  let pot = scenario.pot;
  const random = seededRandom(`${seed}:response:${scenario.street}:${history.length}`);
  const bot = botById[scenario.botId];

  if (action === "check") {
    history.push({ actor: "You", street: scenario.street, action: "Check" });
    const opponentAlreadyActed = history.slice(0, -1).some((item) => item.street === scenario.street && item.actor === "Opponent" && item.action === "Check");
    if (!opponentAlreadyActed && scenario.playerPosition !== "Button" && random() < 0.2 + bot.aggression / 160) {
      const amount = Math.min(
        opponentStack,
        playerStack,
        roundBet(pot * pickSeeded(bot.preferredBetSizes, random) / 100, bigBlind),
      );
      opponentStack -= amount;
      opponentCommitted += amount;
      pot += amount;
      history.push({ actor: "Opponent", street: scenario.street, action: "Bet", amount });
      const response = refreshScenario({
        ...hand,
        playerCommitted,
        opponentCommitted,
        decisions: [...hand.decisions, review],
        scenario: { ...scenario, history, pot, playerStack, opponentStack, toCall: amount },
      }, seed);
      return { kind: "continue", hand: response, label: `Opponent bets $${amount.toLocaleString()} — action is back on you.` };
    }
    if (!opponentAlreadyActed && scenario.playerPosition !== "Button") {
      history.push({ actor: "Opponent", street: scenario.street, action: "Check" });
    }
  } else if (action === "call") {
    const amount = Math.min(scenario.toCall, playerStack);
    playerStack -= amount;
    playerCommitted += amount;
    pot += amount;
    history.push({ actor: "You", street: scenario.street, action: "Call", amount });
  } else {
    const amount = Math.min(
      playerStack,
      scenario.toCall + opponentStack,
      action === "all-in" ? playerStack : Math.max(scenario.toCall + bigBlind, raiseAmount ?? pot),
    );
    playerStack -= amount;
    playerCommitted += amount;
    pot += amount;
    history.push({
      actor: "You",
      street: scenario.street,
      action: action === "all-in" ? "All in" : scenario.toCall > 0 ? "Raise" : "Bet",
      amount,
    });
    const foldChance = Math.max(0.06, Math.min(0.72, (bot.tightness - bot.callingTendency + 58) / 145));
    if (random() < foldChance) {
      history.push({ actor: "Opponent", street: scenario.street, action: "Fold" });
      const won = {
        ...hand,
        playerCommitted,
        opponentCommitted,
        decisions: hand.decisions,
        scenario: { ...scenario, history, pot, playerStack, opponentStack, toCall: 0 },
      };
      return finishHand(won, review, seed, bankroll, "player", "Folds");
    }
    const amountToCall = Math.min(opponentStack, Math.max(0, amount - scenario.toCall));
    opponentStack -= amountToCall;
    opponentCommitted += amountToCall;
    pot += amountToCall;
    history.push({ actor: "Opponent", street: scenario.street, action: "Call", amount: amountToCall });
  }

  const updated: RandomHandState = {
    ...hand,
    playerCommitted,
    opponentCommitted,
    decisions: [...hand.decisions, review],
    scenario: { ...scenario, history, pot, playerStack, opponentStack, toCall: 0 },
  };
  const allIn = playerStack === 0 || opponentStack === 0 || action === "all-in";
  if (scenario.street === "river" || allIn) {
    return showdown(
      { ...updated, decisions: hand.decisions },
      review,
      seed,
      bankroll,
      allIn ? "All in — showdown" : "Betting complete — showdown",
    );
  }
  const advanced = advanceStreet(updated, seed);
  return {
    kind: "continue",
    hand: advanced,
    label: `${advanced.scenario.street === "flop" ? "Dealing the flop" : advanced.scenario.street === "turn" ? "Dealing the turn" : "Dealing the river"} — action continues.`,
  };
}
