import { describe, expect, it } from "vitest";
import { cardKey, createDeck, hasDuplicateCards, shuffleDeck } from "@/engine/deck";
import { compareHandValues, evaluateSeven } from "@/engine/handEvaluator";
import { evaluateDecision, ratingForScore, requiredEquity, scenarioRequiredEquity } from "@/engine/decisionEngine";
import { dailySeed, nextDistinctScenarioSeed, selectScenario, visibleCardSignature } from "@/engine/scenarioGenerator";
import { resolveDecision } from "@/engine/bettingEngine";
import { buildRunoutStages } from "@/engine/runout";
import { createRandomHand, playRandomAction } from "@/engine/randomHandEngine";
import { validateScenario } from "@/engine/scenarioValidator";
import { scenarios } from "@/data/scenarios";
import type { Card } from "@/types/poker";

const card = (rank: Card["rank"], suit: Card["suit"]): Card => ({ rank, suit });

describe("deck", () => {
  it("creates every unique card in a standard deck", () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map(cardKey)).size).toBe(52);
  });

  it("shuffles reproducibly and excludes dealt cards", () => {
    const excluded = [card("A", "spades"), card("K", "spades")];
    expect(shuffleDeck("same", excluded)).toEqual(shuffleDeck("same", excluded));
    expect(shuffleDeck("same", excluded)).toHaveLength(50);
    expect(hasDuplicateCards([...excluded, ...shuffleDeck("same", excluded)])).toBe(false);
  });
});

describe("hand evaluation", () => {
  it("recognizes all major hand classes", () => {
    expect(evaluateSeven([
      card("A", "hearts"), card("K", "hearts"), card("Q", "hearts"),
      card("J", "hearts"), card("T", "hearts"), card("2", "clubs"), card("3", "clubs"),
    ]).category).toBe("Straight Flush");
    expect(evaluateSeven([
      card("9", "hearts"), card("9", "clubs"), card("9", "diamonds"),
      card("9", "spades"), card("A", "hearts"), card("2", "clubs"), card("3", "clubs"),
    ]).category).toBe("Four of a Kind");
    expect(evaluateSeven([
      card("K", "hearts"), card("K", "clubs"), card("K", "diamonds"),
      card("2", "spades"), card("2", "hearts"), card("8", "clubs"), card("3", "clubs"),
    ]).category).toBe("Full House");
  });

  it("compares kickers and supports split pots", () => {
    const board = [card("A", "hearts"), card("K", "clubs"), card("Q", "diamonds"), card("J", "spades"), card("T", "hearts")];
    const first = evaluateSeven([...board, card("2", "clubs"), card("3", "clubs")]);
    const second = evaluateSeven([...board, card("8", "clubs"), card("9", "clubs")]);
    expect(compareHandValues(first, second)).toBe(0);
  });
});

describe("decision and pot math", () => {
  it("calculates the final-pot call price", () => {
    expect(requiredEquity(1200, 400)).toBeCloseTo(0.2);
    expect(scenarioRequiredEquity({ pot: 1600, toCall: 400, potIncludesOutstandingBet: true })).toBeCloseTo(0.2);
  });

  it("maps scores to transparent ratings", () => {
    expect(ratingForScore(90)).toBe("Optimal");
    expect(ratingForScore(76)).toBe("Strong");
    expect(ratingForScore(31)).toBe("Questionable");
  });

  it("selects the highest-scoring recommendation", () => {
    const scenario = scenarios[0]!;
    const action = Object.entries(scenario.actionScores).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0]![0];
    expect(evaluateDecision(scenario, action as never).recommendedAction).toBe(action);
  });

  it("updates the bankroll by exactly the result delta", () => {
    const scenario = scenarios.find((item) => item.availableActions.includes("call"))!;
    const result = resolveDecision(scenario, "call", "stack-test", 10_000);
    expect(result.bankrollAfter).toBe(Math.max(0, 10_000 + result.delta));
  });
});

describe("scenario system", () => {
  it("ships at least fifty valid scenario templates", () => {
    expect(scenarios.length).toBeGreaterThanOrEqual(50);
    expect(scenarios.flatMap(validateScenario)).toEqual([]);
  });

  it("creates a stable daily hand from the calendar date", () => {
    const date = new Date("2026-07-26T12:00:00");
    expect(dailySeed(date)).toBe("2026-07-26");
    expect(selectScenario(dailySeed(date)).id).toBe(selectScenario(dailySeed(date)).id);
  });

  it("changes the visible deal between consecutive hands", () => {
    const first = selectScenario("survival-hand-1", { difficulty: "Beginner" });
    const nextSeed = nextDistinctScenarioSeed("survival", 2, first, { difficulty: "Beginner" });
    const second = selectScenario(nextSeed, { difficulty: "Beginner" });
    expect(visibleCardSignature(second)).not.toBe(visibleCardSignature(first));
  });

  it("plays a flop decision through turn, river, and showdown", () => {
    const flop = selectScenario("flop-runout", { street: "flop" });
    const result = resolveDecision(flop, "call", "flop-runout", 10_000);
    const stages = buildRunoutStages(flop, result);
    expect(stages.map((stage) => stage.street)).toEqual(["turn", "river", "river"]);
    expect(stages.at(-1)?.board).toHaveLength(5);
    expect(stages.at(-1)?.revealOpponent).toBe(true);
    expect(hasDuplicateCards([...flop.playerCards, ...result.opponentCards, ...result.board])).toBe(false);
  });

  it("stops the runout immediately when the opponent folds", () => {
    const flop = selectScenario("folded-pot", { street: "flop" });
    const result = resolveDecision(flop, "call", "folded-pot", 10_000);
    const stages = buildRunoutStages(flop, { ...result, winner: "player", opponentAction: "Folds" });
    expect(stages).toHaveLength(1);
    expect(stages[0]?.board).toEqual(flop.communityCards);
    expect(stages[0]?.revealOpponent).toBe(false);
  });
});

describe("random multi-street hands", () => {
  it("deals unique cards and produces different hands from different seeds", () => {
    const first = createRandomHand("random-one", { bankroll: 10_000, difficulty: "Beginner" });
    const second = createRandomHand("random-two", { bankroll: 10_000, difficulty: "Beginner" });
    const firstCards = [...first.scenario.playerCards, ...first.opponentCards, ...first.fullBoard];
    expect(hasDuplicateCards(firstCards)).toBe(false);
    expect(firstCards.map(cardKey)).not.toEqual(
      [...second.scenario.playerCards, ...second.opponentCards, ...second.fullBoard].map(cardKey),
    );
  });

  it("returns action to the player on every street through showdown", () => {
    let hand = createRandomHand("four-street-hand", { bankroll: 10_000, difficulty: "Intermediate" });
    const visited = new Set([hand.scenario.street]);
    let decisions = 0;
    let completed: ReturnType<typeof playRandomAction> | null = null;
    while (decisions < 10) {
      const action = hand.scenario.availableActions.includes("call")
        ? "call"
        : hand.scenario.availableActions.includes("check")
          ? "check"
          : "fold";
      const outcome = playRandomAction(hand, action, "four-street-hand", 10_000);
      decisions += 1;
      if (outcome.kind === "complete") {
        completed = outcome;
        break;
      }
      hand = outcome.hand;
      visited.add(hand.scenario.street);
    }
    expect([...visited]).toEqual(["preflop", "flop", "turn", "river"]);
    expect(completed?.kind).toBe("complete");
    if (completed?.kind === "complete") {
      expect(completed.result.board).toHaveLength(5);
      expect(completed.result.streetDecisions).toBe(decisions);
      expect(completed.result.streetReviews).toHaveLength(decisions);
      expect([...new Set(completed.result.streetReviews?.map((review) => review.street) ?? [])]).toEqual([
        "preflop", "flop", "turn", "river",
      ]);
      expect(completed.result.streetReviews?.every((review) =>
        review.decision.actionScores[review.decision.selectedAction] !== undefined
        && review.decision.explanation.length > 0
      )).toBe(true);
    }
  });

  it("completes varied generated deals without exceeding the bankroll", () => {
    for (let index = 0; index < 20; index += 1) {
      const bankroll = index === 0 ? 750 : 10_000;
      let hand = createRandomHand(`generated-${index}`, { bankroll, difficulty: "Advanced" });
      expect(hand.initialPlayerStack).toBeLessThanOrEqual(bankroll);
      let result: ReturnType<typeof playRandomAction> | null = null;
      for (let decision = 0; decision < 10; decision += 1) {
        const action = hand.scenario.availableActions.includes("call")
          ? "call"
          : hand.scenario.availableActions.includes("check")
            ? "check"
            : "fold";
        const outcome = playRandomAction(hand, action, `generated-${index}`, bankroll);
        if (outcome.kind === "complete") {
          result = outcome;
          break;
        }
        hand = outcome.hand;
      }
      expect(result?.kind).toBe("complete");
      if (result?.kind === "complete") {
        expect(result.result.bankrollAfter).toBe(Math.max(0, bankroll + result.result.delta));
      }
    }
  });
});
