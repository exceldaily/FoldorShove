import type { Card, HandValue, Rank } from "@/types/poker";

const rankValue: Record<Rank, number> = {
  "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8,
  "9": 9, T: 10, J: 11, Q: 12, K: 13, A: 14,
};

function evaluateFive(cards: Card[]): HandValue {
  const values = cards.map((card) => rankValue[card.rank]).sort((a, b) => b - a);
  const counts = new Map<number, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const flush = cards.every((card) => card.suit === cards[0]!.suit);
  const unique = [...new Set(values)];
  if (unique.includes(14)) unique.push(1);
  let straightHigh = 0;
  for (let index = 0; index <= unique.length - 5; index += 1) {
    if (unique[index]! - unique[index + 4]! === 4) {
      straightHigh = unique[index]!;
      break;
    }
  }
  const build = (rank: number, category: HandValue["category"], kickers: number[]): HandValue => ({
    rank, category, kickers, description: category,
  });
  if (flush && straightHigh) return build(8, "Straight Flush", [straightHigh]);
  if (groups[0]![1] === 4) return build(7, "Four of a Kind", [groups[0]![0], groups[1]![0]]);
  if (groups[0]![1] === 3 && groups[1]![1] === 2) return build(6, "Full House", [groups[0]![0], groups[1]![0]]);
  if (flush) return build(5, "Flush", values);
  if (straightHigh) return build(4, "Straight", [straightHigh]);
  if (groups[0]![1] === 3) {
    return build(3, "Three of a Kind", [groups[0]![0], ...groups.slice(1).map(([value]) => value)]);
  }
  if (groups[0]![1] === 2 && groups[1]![1] === 2) {
    return build(2, "Two Pair", [Math.max(groups[0]![0], groups[1]![0]), Math.min(groups[0]![0], groups[1]![0]), groups[2]![0]]);
  }
  if (groups[0]![1] === 2) {
    return build(1, "Pair", [groups[0]![0], ...groups.slice(1).map(([value]) => value)]);
  }
  return build(0, "High Card", values);
}

function combinations<T>(items: T[], choose: number): T[][] {
  if (choose === 0) return [[]];
  const result: T[][] = [];
  for (let index = 0; index <= items.length - choose; index += 1) {
    for (const rest of combinations(items.slice(index + 1), choose - 1)) {
      result.push([items[index]!, ...rest]);
    }
  }
  return result;
}

export function compareHandValues(a: HandValue, b: HandValue): number {
  if (a.rank !== b.rank) return a.rank - b.rank;
  const length = Math.max(a.kickers.length, b.kickers.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (a.kickers[index] ?? 0) - (b.kickers[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

export function evaluateSeven(cards: Card[]): HandValue {
  if (cards.length < 5 || cards.length > 7) throw new Error("Hand evaluation requires five to seven cards.");
  return combinations(cards, 5)
    .map(evaluateFive)
    .sort((a, b) => compareHandValues(b, a))[0]!;
}
