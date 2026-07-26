import { PlayingCard } from "@/components/poker/PlayingCard";
import { botById } from "@/data/botProfiles";
import type { Scenario } from "@/types/poker";

const money = (value: number) => `$${value.toLocaleString()}`;

export function PokerTable({ scenario }: { scenario: Scenario }) {
  const bot = botById[scenario.botId];
  return (
    <section className="table-wrap" aria-label="Poker table">
      <div className="opponent-seat">
        <div className="avatar">{bot.initials}</div>
        <div><strong>{bot.name}</strong><span>{money(scenario.opponentStack)}</span></div>
        <div className="hole-cards mini"><PlayingCard hidden small /><PlayingCard hidden small /></div>
      </div>
      <div className="table-felt">
        <div className="street-label">{scenario.street.toUpperCase()} · {scenario.texture}</div>
        <div className="community-cards">
          {[0, 1, 2, 3, 4].map((index) => (
            <PlayingCard card={scenario.communityCards[index]} hidden={!scenario.communityCards[index]} key={index} />
          ))}
        </div>
        <div className="pot-chip">POT <strong>{money(scenario.pot)}</strong></div>
      </div>
      <div className="player-seat">
        <div className="hole-cards"><PlayingCard card={scenario.playerCards[0]} /><PlayingCard card={scenario.playerCards[1]} /></div>
        <div className="you-label"><span>YOU · {scenario.playerPosition}</span><strong>{money(scenario.playerStack)}</strong></div>
      </div>
    </section>
  );
}
