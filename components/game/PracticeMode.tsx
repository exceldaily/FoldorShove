"use client";

import { useState } from "react";
import { GameScreen } from "./GameScreen";
import { botProfiles } from "@/data/botProfiles";
import type { Difficulty, OpponentKind, PokerStreet } from "@/types/poker";

export function PracticeMode() {
  const [started, setStarted] = useState(false);
  const [street, setStreet] = useState<PokerStreet | "">("");
  const [difficulty, setDifficulty] = useState<Difficulty | "">("");
  const [botId, setBotId] = useState<OpponentKind | "">("");
  if (started) {
    return <GameScreen mode="practice" filters={{
      street: street || undefined,
      difficulty: difficulty || undefined, botId: botId || undefined,
    }} />;
  }
  return (
    <main className="page-shell practice-page">
      <div className="page-intro">
        <span className="eyebrow">No bankroll pressure</span>
        <h1>Practice a specific edge.</h1>
        <p>Choose where to enter the hand, then play a fresh shuffled deal. Results still count toward street accuracy, but your run bankroll stays untouched.</p>
      </div>
      <section className="filter-panel">
        <div className="filter-group">
          <label htmlFor="street">Street</label>
          <select id="street" value={street} onChange={(event) => setStreet(event.target.value as PokerStreet | "")}>
            <option value="">Any street</option><option value="preflop">Preflop</option><option value="flop">Flop</option><option value="turn">Turn</option><option value="river">River</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Deal generator</label>
          <div className="random-deal-note"><strong>Fully randomized</strong><small>Unique hole cards, board, position, stacks, and action.</small></div>
        </div>
        <div className="filter-group">
          <label htmlFor="opponent">Opponent type</label>
          <select id="opponent" value={botId} onChange={(event) => setBotId(event.target.value as OpponentKind | "")}>
            <option value="">Any opponent</option>{botProfiles.map((bot) => <option value={bot.id} key={bot.id}>{bot.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="difficulty">Difficulty</label>
          <select id="difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty | "")}>
            <option value="">Any difficulty</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>Expert</option>
          </select>
        </div>
        <div className="topic-grid random-deal-features" aria-label="Random deal features">
          {["52-card shuffle", "All four streets", "Dynamic bet sizes", "Varied opponents", "Live pot odds", "No repeated scripts"].map((feature) => (
            <span key={feature}>{feature}</span>
          ))}
        </div>
        <button className="btn primary large" onClick={() => setStarted(true)}>Start practice session →</button>
      </section>
    </main>
  );
}
