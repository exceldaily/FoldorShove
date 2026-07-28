import { PlayingCard } from "@/components/poker/PlayingCard";
import { OpponentPortrait } from "@/components/game/OpponentPortrait";
import { botById } from "@/data/botProfiles";
import type { Card, PokerStreet, Scenario } from "@/types/poker";

const money = (value: number) => `$${value.toLocaleString()}`;

export function PokerTable({ scenario, displayBoard, displayStreet, revealedOpponentCards, status, tier = 1, tableName = "House Table", tierLabel = "House Felt" }: {
  scenario: Scenario;
  displayBoard: Card[];
  displayStreet: PokerStreet;
  revealedOpponentCards: [Card, Card] | null;
  status: string | null;
  tier?: number;
  tableName?: string;
  tierLabel?: string;
}) {
  const bot = botById[scenario.botId];
  const visualTier = Math.min(5, Math.max(1, tier));
  const opponentWager = [...scenario.history].reverse().find((action) =>
    action.actor === "Opponent"
    && action.street === scenario.street
    && Boolean(action.amount)
  );
  return (
    <section className={`table-wrap premium-table table-tier-${visualTier}`} aria-label={`${tableName} poker table`}>
      <div className="table-room-sign">
        <span>{tierLabel}</span>
        <strong>{tableName}</strong>
      </div>
      <div className="opponent-seat">
        <OpponentPortrait bot={bot} />
        <div><strong>{bot.name}</strong><span>{money(scenario.opponentStack)}</span></div>
        <div className="opponent-hand-area">
          <div className={`hole-cards mini ${revealedOpponentCards ? "opponent-reveal" : ""}`}>
            <PlayingCard card={revealedOpponentCards?.[0]} hidden={!revealedOpponentCards} small />
            <PlayingCard card={revealedOpponentCards?.[1]} hidden={!revealedOpponentCards} small />
          </div>
          {opponentWager?.amount && (
            <div className="opponent-wager" aria-label={`Opponent ${opponentWager.action}, ${money(opponentWager.amount)}`}>
              <span className="wager-chip-stack" aria-hidden="true"><i /><i /><i /></span>
              <span><small>{opponentWager.action}</small><strong>{money(opponentWager.amount)}</strong></span>
            </div>
          )}
        </div>
      </div>
      <div className="table-felt">
        <div className="table-appointments" aria-hidden="true">
          <i /><i /><i /><i /><i /><i />
        </div>
        <div className="felt-crest" aria-hidden="true"><span>F/S</span></div>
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
