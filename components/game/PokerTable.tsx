import { PlayingCard } from "@/components/poker/PlayingCard";
import { botById } from "@/data/botProfiles";
import type { Card, PokerStreet, Scenario } from "@/types/poker";

const money = (value: number) => `$${value.toLocaleString()}`;

export function PokerTable({ scenario, displayBoard, displayStreet, revealedOpponentCards, status }: {
  scenario: Scenario;
  displayBoard: Card[];
  displayStreet: PokerStreet;
  revealedOpponentCards: [Card, Card] | null;
  status: string | null;
}) {
  const bot = botById[scenario.botId];
  return (
    <section className="table-wrap" aria-label="Poker table">
      <div className="opponent-seat">
        <div className="avatar">{bot.initials}</div>
        <div><strong>{bot.name}</strong><span>{money(scenario.opponentStack)}</span></div>
        <div className={`hole-cards mini ${revealedOpponentCards ? "opponent-reveal" : ""}`}>
          <PlayingCard card={revealedOpponentCards?.[0]} hidden={!revealedOpponentCards} small />
          <PlayingCard card={revealedOpponentCards?.[1]} hidden={!revealedOpponentCards} small />
        </div>
      </div>
      <div className="table-felt">
        <div className="street-label">{displayStreet.toUpperCase()} · {scenario.texture}</div>
        <div className="community-cards">
          {[0, 1, 2, 3, 4].map((index) => (
            <div className={`board-card-slot ${displayBoard[index] && index >= scenario.communityCards.length ? "new-card" : ""}`} key={index}>
              <PlayingCard card={displayBoard[index]} hidden={!displayBoard[index]} />
            </div>
          ))}
        </div>
        <div className="pot-chip">POT <strong>{money(scenario.pot)}</strong></div>
        {status && <div className="runout-status" aria-live="polite"><i />{status}</div>}
      </div>
      <div className="player-seat">
        <div className="hole-cards"><PlayingCard card={scenario.playerCards[0]} /><PlayingCard card={scenario.playerCards[1]} /></div>
        <div className="you-label"><span>YOU · {scenario.playerPosition}</span><strong>{money(scenario.playerStack)}</strong></div>
      </div>
    </section>
  );
}
