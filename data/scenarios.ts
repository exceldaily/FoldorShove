import type { Card, OpponentKind, PlayerAction, Scenario } from "@/types/poker";
import { botProfiles } from "./botProfiles";
import { validateScenarios } from "@/engine/scenarioValidator";

const c = (rank: Card["rank"], suit: Card["suit"]): Card => ({ rank, suit });

type BaseScenario = Omit<Scenario, "id" | "botId" | "opponentRange"> & { slug: string };

const bases: BaseScenario[] = [
  {
    slug: "premium-pressure", category: "Strong preflop hands", difficulty: "Intermediate", street: "preflop",
    playerCards: [c("A", "hearts"), c("K", "hearts")], communityCards: [],
    pot: 450, playerStack: 5200, opponentStack: 4800, blinds: "75 / 150",
    playerPosition: "Button", opponentPosition: "Big Blind",
    history: [{ actor: "You", street: "preflop", action: "Raise", amount: 375 }, { actor: "Opponent", street: "preflop", action: "Re-raise", amount: 1200 }],
    toCall: 825, availableActions: ["fold", "call", "raise", "all-in"],
    possibleHands: [
      { cards: [c("Q", "spades"), c("Q", "diamonds")], weight: 35, label: "QQ" },
      { cards: [c("J", "clubs"), c("J", "diamonds")], weight: 25, label: "JJ" },
      { cards: [c("A", "spades"), c("Q", "diamonds")], weight: 40, label: "AQ" },
    ],
    actionScores: { fold: 8, call: 84, raise: 94, "all-in": 82 },
    explanation: "Ace-king suited is near the top of your range. In position and at this stack depth, applying pressure is best; calling remains strong when the opponent's re-raise range is narrow.",
    concepts: ["Range Advantage", "Position", "Fold Equity"], raiseSizes: [2100, 2600, 5200], equity: 0.55,
    texture: "Premium preflop collision",
  },
  {
    slug: "trash-under-fire", category: "Obvious folds", difficulty: "Beginner", street: "preflop",
    playerCards: [c("7", "clubs"), c("2", "diamonds")], communityCards: [],
    pot: 300, playerStack: 3950, opponentStack: 4200, blinds: "50 / 100",
    playerPosition: "Small Blind", opponentPosition: "Big Blind",
    history: [{ actor: "You", street: "preflop", action: "Raise", amount: 250 }, { actor: "Opponent", street: "preflop", action: "All in", amount: 4200 }],
    toCall: 3700, availableActions: ["fold", "call", "all-in"],
    possibleHands: [
      { cards: [c("A", "spades"), c("A", "diamonds")], weight: 40, label: "AA" },
      { cards: [c("K", "spades"), c("K", "hearts")], weight: 35, label: "KK" },
      { cards: [c("A", "clubs"), c("K", "diamonds")], weight: 25, label: "AK" },
    ],
    actionScores: { fold: 100, call: 2, "all-in": 1 },
    explanation: "Seven-deuce offsuit has almost no equity against a large preflop shove range. The chips already invested are sunk; protect the rest of the stack.",
    concepts: ["Discipline", "Sunk Cost", "Range Advantage"], equity: 0.12,
    texture: "Weakest starting hand",
  },
  {
    slug: "nut-draw", category: "Drawing hands", difficulty: "Intermediate", street: "flop",
    playerCards: [c("A", "hearts"), c("5", "hearts")],
    communityCards: [c("K", "hearts"), c("9", "hearts"), c("2", "clubs")],
    pot: 1200, playerStack: 4600, opponentStack: 5100, blinds: "50 / 100",
    playerPosition: "Button", opponentPosition: "Big Blind",
    history: [{ actor: "You", street: "preflop", action: "Raise", amount: 250 }, { actor: "Opponent", street: "preflop", action: "Call", amount: 250 }, { actor: "Opponent", street: "flop", action: "Bet", amount: 400 }],
    toCall: 400, availableActions: ["fold", "call", "raise", "all-in"],
    possibleHands: [
      { cards: [c("K", "spades"), c("Q", "clubs")], weight: 45, label: "Top pair" },
      { cards: [c("9", "clubs"), c("9", "diamonds")], weight: 20, label: "Set" },
      { cards: [c("Q", "hearts"), c("J", "clubs")], weight: 35, label: "Pair plus draw" },
    ],
    actionScores: { fold: 10, call: 92, raise: 82, "all-in": 57 },
    explanation: "The nut-flush draw has nine clean heart outs and often additional ace outs. Calling needs only 20% equity, well below the draw's estimated equity.",
    concepts: ["Pot Odds", "Drawing Hands", "Implied Odds"], raiseSizes: [1200, 1600, 2200], equity: 0.39,
    texture: "Two-tone high-card board",
  },
  {
    slug: "station-value", category: "Value betting", difficulty: "Beginner", street: "flop",
    playerCards: [c("A", "spades"), c("Q", "diamonds")],
    communityCards: [c("Q", "clubs"), c("7", "hearts"), c("2", "spades")],
    pot: 900, playerStack: 5400, opponentStack: 5200, blinds: "50 / 100",
    playerPosition: "Cutoff", opponentPosition: "Big Blind",
    history: [{ actor: "You", street: "preflop", action: "Raise", amount: 250 }, { actor: "Opponent", street: "preflop", action: "Call", amount: 250 }, { actor: "Opponent", street: "flop", action: "Bet", amount: 250 }],
    toCall: 250, availableActions: ["fold", "call", "raise", "all-in"],
    possibleHands: [
      { cards: [c("Q", "hearts"), c("J", "clubs")], weight: 35, label: "Weaker queen" },
      { cards: [c("7", "clubs"), c("6", "clubs")], weight: 35, label: "Middle pair" },
      { cards: [c("K", "clubs"), c("J", "spades")], weight: 30, label: "Overcards" },
    ],
    actionScores: { fold: 5, call: 83, raise: 96, "all-in": 42 },
    explanation: "Top pair with the best kicker is far ahead of a wide lead range. Raise for value now, especially against opponents who call with weaker queens and sevens.",
    concepts: ["Value Betting", "Range Advantage", "Bet Sizing"], raiseSizes: [750, 1000, 1350], equity: 0.76,
    texture: "Dry disconnected flop",
  },
  {
    slug: "set-vs-trap", category: "Sets", difficulty: "Intermediate", street: "turn",
    playerCards: [c("8", "spades"), c("8", "clubs")],
    communityCards: [c("K", "hearts"), c("8", "diamonds"), c("3", "spades"), c("2", "hearts")],
    pot: 2100, playerStack: 6500, opponentStack: 5700, blinds: "100 / 200",
    playerPosition: "Button", opponentPosition: "Big Blind",
    history: [{ actor: "You", street: "flop", action: "Bet", amount: 600 }, { actor: "Opponent", street: "flop", action: "Call", amount: 600 }, { actor: "Opponent", street: "turn", action: "Check-raise", amount: 1800 }],
    toCall: 1200, availableActions: ["fold", "call", "raise", "all-in"],
    possibleHands: [
      { cards: [c("K", "spades"), c("K", "diamonds")], weight: 12, label: "Top set" },
      { cards: [c("K", "clubs"), c("8", "hearts")], weight: 25, label: "Two pair" },
      { cards: [c("A", "hearts"), c("5", "hearts")], weight: 30, label: "Nut-flush draw" },
      { cards: [c("3", "clubs"), c("3", "diamonds")], weight: 33, label: "Lower set" },
    ],
    actionScores: { fold: 3, call: 78, raise: 94, "all-in": 90 },
    explanation: "Middle set is strong enough to build a large pot. The check-raise contains lower sets, two pair, and heart draws; only a small part of the range has you crushed.",
    concepts: ["Value Betting", "Range Construction", "Stack-to-Pot Ratio"], raiseSizes: [3400, 4300, 6500], equity: 0.71,
    texture: "Wet turn with check-raise",
  },
  {
    slug: "open-ender", category: "Straight draws", difficulty: "Beginner", street: "turn",
    playerCards: [c("J", "clubs"), c("T", "clubs")],
    communityCards: [c("9", "spades"), c("8", "diamonds"), c("2", "hearts"), c("4", "clubs")],
    pot: 1600, playerStack: 3800, opponentStack: 4300, blinds: "50 / 100",
    playerPosition: "Button", opponentPosition: "Cutoff",
    history: [{ actor: "Opponent", street: "flop", action: "Bet", amount: 350 }, { actor: "You", street: "flop", action: "Call", amount: 350 }, { actor: "Opponent", street: "turn", action: "Bet", amount: 500 }],
    toCall: 500, availableActions: ["fold", "call", "raise", "all-in"],
    possibleHands: [
      { cards: [c("A", "spades"), c("9", "diamonds")], weight: 40, label: "Top pair" },
      { cards: [c("K", "spades"), c("K", "diamonds")], weight: 30, label: "Overpair" },
      { cards: [c("A", "clubs"), c("Q", "hearts")], weight: 30, label: "Overcards" },
    ],
    actionScores: { fold: 36, call: 90, raise: 66, "all-in": 42 },
    explanation: "Eight straight outs give about 17% river equity before considering clean overcard outs. The price requires roughly 19%; implied odds make the call defensible and usually best.",
    concepts: ["Pot Odds", "Drawing Hands", "Implied Odds"], equity: 0.23,
    texture: "Disconnected blank turn",
  },
  {
    slug: "river-catcher", category: "Bluff catching", difficulty: "Advanced", street: "river",
    playerCards: [c("A", "clubs"), c("J", "diamonds")],
    communityCards: [c("A", "hearts"), c("K", "spades"), c("7", "clubs"), c("4", "diamonds"), c("2", "spades")],
    pot: 3200, playerStack: 6800, opponentStack: 5900, blinds: "100 / 200",
    playerPosition: "Big Blind", opponentPosition: "Button",
    history: [{ actor: "Opponent", street: "flop", action: "Bet", amount: 450 }, { actor: "You", street: "flop", action: "Call", amount: 450 }, { actor: "Opponent", street: "turn", action: "Check" }, { actor: "Opponent", street: "river", action: "Bet", amount: 2400 }],
    toCall: 2400, availableActions: ["fold", "call"],
    possibleHands: [
      { cards: [c("A", "spades"), c("Q", "diamonds")], weight: 30, label: "Better ace" },
      { cards: [c("K", "hearts"), c("Q", "clubs")], weight: 20, label: "Second pair" },
      { cards: [c("Q", "hearts"), c("T", "hearts")], weight: 30, label: "Missed broadway draw" },
      { cards: [c("6", "hearts"), c("5", "hearts")], weight: 20, label: "Missed wheel draw" },
    ],
    actionScores: { fold: 72, call: 91 },
    explanation: "This polarized sizing needs a bluff catch roughly 30% of the time. Against an aggressive range containing missed broadway and wheel draws, top pair is high enough to call.",
    concepts: ["Bluff Catcher", "Pot Odds", "Polarized Range", "Blockers"], equity: 0.42,
    texture: "Dry river, polarized overbet",
  },
  {
    slug: "thin-river", category: "Thin value", difficulty: "Advanced", street: "river",
    playerCards: [c("K", "clubs"), c("Q", "hearts")],
    communityCards: [c("K", "spades"), c("Q", "diamonds"), c("7", "spades"), c("3", "clubs"), c("2", "hearts")],
    pot: 2800, playerStack: 7200, opponentStack: 5100, blinds: "100 / 200",
    playerPosition: "Button", opponentPosition: "Big Blind",
    history: [{ actor: "You", street: "flop", action: "Bet", amount: 500 }, { actor: "Opponent", street: "flop", action: "Call", amount: 500 }, { actor: "You", street: "turn", action: "Check" }, { actor: "Opponent", street: "river", action: "Check" }],
    toCall: 0, availableActions: ["check", "raise", "all-in"],
    possibleHands: [
      { cards: [c("K", "diamonds"), c("J", "clubs")], weight: 45, label: "Top pair" },
      { cards: [c("Q", "spades"), c("J", "diamonds")], weight: 30, label: "Second pair" },
      { cards: [c("A", "spades"), c("7", "diamonds")], weight: 25, label: "Third pair" },
    ],
    actionScores: { check: 70, raise: 96, "all-in": 58 },
    explanation: "Top two pair is comfortably ahead of the checking range. A medium value bet is paid by many top-pair hands; shoving risks folding out too much of the weaker range.",
    concepts: ["Thin Value", "Bet Sizing", "Calling Tendency"], raiseSizes: [925, 1400, 1850, 2800], equity: 0.86,
    texture: "Safe river after turn check",
  },
  {
    slug: "missed-draw-bluff", category: "Bluffing", difficulty: "Advanced", street: "river",
    playerCards: [c("J", "hearts"), c("T", "hearts")],
    communityCards: [c("A", "hearts"), c("8", "hearts"), c("3", "clubs"), c("4", "diamonds"), c("2", "spades")],
    pot: 2400, playerStack: 6100, opponentStack: 6400, blinds: "100 / 200",
    playerPosition: "Button", opponentPosition: "Big Blind",
    history: [{ actor: "You", street: "flop", action: "Bet", amount: 400 }, { actor: "Opponent", street: "flop", action: "Call", amount: 400 }, { actor: "You", street: "turn", action: "Bet", amount: 1100 }, { actor: "Opponent", street: "turn", action: "Call", amount: 1100 }, { actor: "Opponent", street: "river", action: "Check" }],
    toCall: 0, availableActions: ["check", "raise", "all-in"],
    possibleHands: [
      { cards: [c("A", "spades"), c("9", "diamonds")], weight: 45, label: "Top pair" },
      { cards: [c("8", "clubs"), c("7", "clubs")], weight: 35, label: "Second pair" },
      { cards: [c("6", "clubs"), c("5", "diamonds")], weight: 20, label: "Straight" },
    ],
    actionScores: { check: 88, raise: 52, "all-in": 34 },
    explanation: "The missed hearts are a natural bluff candidate, but this opponent's range contains many ace-x hands that dislike folding. Checking preserves the stack; bluff selectively against tighter opponents.",
    concepts: ["Fold Equity", "Blockers", "Opponent Type"], raiseSizes: [1600, 2400, 6100], equity: 0.11,
    texture: "Missed flush draw on a low river",
  },
  {
    slug: "short-stack-jam", category: "Short-stack play", difficulty: "Intermediate", street: "preflop",
    playerCards: [c("6", "clubs"), c("6", "diamonds")], communityCards: [],
    pot: 450, playerStack: 1600, opponentStack: 8200, blinds: "100 / 200",
    playerPosition: "Button", opponentPosition: "Big Blind",
    history: [{ actor: "Opponent", street: "preflop", action: "Post big blind", amount: 200 }],
    toCall: 200, availableActions: ["fold", "call", "raise", "all-in"],
    possibleHands: [
      { cards: [c("A", "spades"), c("K", "diamonds")], weight: 25, label: "AK" },
      { cards: [c("A", "hearts"), c("9", "clubs")], weight: 35, label: "A9" },
      { cards: [c("K", "spades"), c("Q", "diamonds")], weight: 40, label: "KQ" },
    ],
    actionScores: { fold: 22, call: 48, raise: 68, "all-in": 96 },
    explanation: "With eight big blinds, a small pair has enough showdown equity and benefits enormously from fold equity. Shoving prevents awkward postflop play and captures the dead chips.",
    concepts: ["Fold Equity", "Effective Stack", "Short Stack"], equity: 0.52,
    texture: "Eight-big-blind button spot",
  },
];

const personalityAdjustments: Record<OpponentKind, Partial<Record<PlayerAction, number>>> = {
  rock: { fold: 4, call: -4, raise: 3, "all-in": 3 },
  maniac: { fold: -4, call: 7, raise: 2, "all-in": 2 },
  station: { fold: -2, call: 2, raise: 7, "all-in": -4 },
  grinder: { fold: 0, call: 0, raise: 0, "all-in": 0 },
  trapper: { fold: 3, call: 3, raise: -2, "all-in": -2 },
};

export const scenarios: Scenario[] = bases.flatMap((base) =>
  botProfiles.map((bot) => {
    const { slug, ...scenario } = base;
    const adjustment = personalityAdjustments[bot.id];
    const actionScores = Object.fromEntries(
      Object.entries(scenario.actionScores).map(([action, score]) => [
        action,
        Math.max(0, Math.min(100, (score ?? 0) + (adjustment[action as PlayerAction] ?? 0))),
      ]),
    ) as Scenario["actionScores"];
    return {
      ...scenario,
      id: `${slug}-${bot.id}`,
      botId: bot.id,
      actionScores,
      opponentRange: `${bot.name}: ${bot.rangeAdjustment}`,
    };
  }),
);

if (process.env.NODE_ENV !== "production") validateScenarios(scenarios);

export const scenarioCategories = [...new Set(scenarios.map((scenario) => scenario.category))];
