export type Suit = "clubs" | "diamonds" | "hearts" | "spades";
export type Rank =
  | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
  | "T" | "J" | "Q" | "K" | "A";

export interface Card {
  rank: Rank;
  suit: Suit;
}

export type HandCategory =
  | "High Card" | "Pair" | "Two Pair" | "Three of a Kind"
  | "Straight" | "Flush" | "Full House" | "Four of a Kind"
  | "Straight Flush";

export type PokerStreet = "preflop" | "flop" | "turn" | "river";
export type PlayerAction = "fold" | "check" | "call" | "raise" | "all-in";
export type DecisionRating = "Optimal" | "Strong" | "Acceptable" | "Questionable" | "Poor";
export type Difficulty = "Beginner" | "Intermediate" | "Advanced" | "Expert";
export type OpponentKind = "rock" | "maniac" | "station" | "grinder" | "trapper";

export interface HandValue {
  category: HandCategory;
  rank: number;
  kickers: number[];
  description: string;
}

export interface BettingAction {
  actor: "You" | "Opponent";
  street: PokerStreet;
  action: string;
  amount?: number;
}

export interface BotProfile {
  id: OpponentKind;
  name: string;
  initials: string;
  portrait: string;
  description: string;
  aggression: number;
  bluffFrequency: number;
  callingTendency: number;
  tightness: number;
  preferredBetSizes: number[];
  rangeAdjustment: string;
}

export interface WeightedHand {
  cards: [Card, Card];
  weight: number;
  label: string;
}

export interface Scenario {
  id: string;
  category: string;
  difficulty: Difficulty;
  street: PokerStreet;
  playerCards: [Card, Card];
  communityCards: Card[];
  pot: number;
  playerStack: number;
  opponentStack: number;
  blinds: string;
  playerPosition: string;
  opponentPosition: string;
  history: BettingAction[];
  toCall: number;
  potIncludesOutstandingBet?: boolean;
  availableActions: PlayerAction[];
  botId: OpponentKind;
  opponentRange: string;
  possibleHands: WeightedHand[];
  actionScores: Partial<Record<PlayerAction, number>>;
  explanation: string;
  concepts: string[];
  raiseSizes?: number[];
  equity: number;
  texture: string;
}

export interface DecisionEvaluation {
  selectedAction: PlayerAction;
  recommendedAction: PlayerAction;
  score: number;
  rating: DecisionRating;
  actionScores: Partial<Record<PlayerAction, number>>;
  explanation: string;
  concepts: string[];
  requiredEquity: number;
  estimatedEquity: number;
  strategicallyValid: boolean;
}

export interface StreetDecisionReview {
  sequence: number;
  street: PokerStreet;
  board: Card[];
  pot: number;
  toCall: number;
  playerStack: number;
  decision: DecisionEvaluation;
}

export interface HandResult {
  scenarioId: string;
  seed: string;
  decision: DecisionEvaluation;
  opponentCards: [Card, Card];
  opponentAction: string;
  board: Card[];
  playerHand: HandValue;
  opponentHand: HandValue;
  winner: "player" | "opponent" | "tie";
  delta: number;
  potAwarded: number;
  bankrollAfter: number;
  playedAt: string;
  streetDecisions?: number;
  streetReviews?: StreetDecisionReview[];
}

export interface RunState {
  active: boolean;
  startingBankroll: number;
  bankroll: number;
  handNumber: number;
  streak: number;
  bestStreak: number;
  correct: number;
  decisions: number;
  difficulty: Difficulty;
  largestPotWon: number;
  largestPotLost: number;
}

export interface PlayerStatistics {
  totalHands: number;
  totalDecisions: number;
  correctDecisions: number;
  bankrollHighScore: number;
  longestStreak: number;
  optimalDecisions: number;
  strongDecisions: number;
  acceptableDecisions: number;
  questionableDecisions: number;
  poorDecisions: number;
  byStreet: Record<PokerStreet, { played: number; correct: number }>;
  byOpponent: Record<OpponentKind, { played: number; correct: number }>;
  byCategory: Record<string, { played: number; correct: number }>;
  recentHands: HandResult[];
  xp: number;
  level: number;
  achievements: string[];
}

export interface GameSettings {
  sound: boolean;
  animationSpeed: "fast" | "normal" | "off";
  reducedMotion: boolean;
  timer: boolean;
  beginnerHints: boolean;
  showPotOdds: boolean;
  fourColorDeck: boolean;
  confirmAllIn: boolean;
}
