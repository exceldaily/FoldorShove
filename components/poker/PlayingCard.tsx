import type { Card } from "@/types/poker";

const suitMark = { clubs: "♣", diamonds: "♦", hearts: "♥", spades: "♠" };
const spokenSuit = { clubs: "clubs", diamonds: "diamonds", hearts: "hearts", spades: "spades" };

export function PlayingCard({ card, hidden = false, small = false }: { card?: Card; hidden?: boolean; small?: boolean }) {
  if (hidden || !card) {
    return <div className={`playing-card card-back ${small ? "small" : ""}`} aria-label="Hidden card"><span>F/S</span></div>;
  }
  const rank = card.rank === "T" ? "10" : card.rank;
  return (
    <div className={`playing-card ${card.suit} ${small ? "small" : ""}`} aria-label={`${rank} of ${spokenSuit[card.suit]}`}>
      <span className="card-rank">{rank}</span>
      <span className="card-suit">{suitMark[card.suit]}</span>
    </div>
  );
}
