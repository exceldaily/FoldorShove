import type { Card, Rank, Suit } from "@/types/poker";
import { seededRandom } from "./rng";

export const SUITS: Suit[] = ["clubs", "diamonds", "hearts", "spades"];
export const RANKS: Rank[] = ["2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K", "A"];

export const cardKey = (card: Card) => `${card.rank}${card.suit[0]}`;

export function createDeck(): Card[] {
  return SUITS.flatMap((suit) => RANKS.map((rank) => ({ rank, suit })));
}

export function shuffleDeck(seed: string, excluded: Card[] = []): Card[] {
  const blocked = new Set(excluded.map(cardKey));
  const deck = createDeck().filter((card) => !blocked.has(cardKey(card)));
  const random = seededRandom(seed);
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [deck[index], deck[swap]] = [deck[swap]!, deck[index]!];
  }
  return deck;
}

export function hasDuplicateCards(cards: Card[]): boolean {
  return new Set(cards.map(cardKey)).size !== cards.length;
}
