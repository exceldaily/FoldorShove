"use client";

import { useState } from "react";
import { GameScreen } from "./GameScreen";
import { botProfiles } from "@/data/botProfiles";
import { scenarioCategories } from "@/data/scenarios";
import type { Difficulty, OpponentKind, PokerStreet } from "@/types/poker";

export function PracticeMode() {
  const [started, setStarted] = useState(false);
  const [street, setStreet] = useState<PokerStreet | "">("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty | "">("");
  const [botId, setBotId] = useState<OpponentKind | "">("");
  if (started) {
    return <GameScreen mode="practice" filters={{
      street: street || undefined, category: category || undefined,
      difficulty: difficulty || undefined, botId: botId || undefined,
    }} />;
  }
  return (
    <main className="page-shell practice-page">
      <div className="page-intro">
        <span className="eyebrow">No bankroll pressure</span>
        <h1>Practice a specific edge.</h1>
        <p>Filter the deck toward the spots you want to sharpen. Results still count toward category accuracy, but your run bankroll stays untouched.</p>
      </div>
      <section className="filter-panel">
        <div className="filter-group">
          <label htmlFor="street">Street</label>
          <select id="street" value={street} onChange={(event) => setStreet(event.target.value as PokerStreet | "")}>
            <option value="">Any street</option><option value="preflop">Preflop</option><option value="flop">Flop</option><option value="turn">Turn</option><option value="river">River</option>
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="category">Scenario</label>
          <select id="category" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Any concept</option>{scenarioCategories.map((item) => <option value={item} key={item}>{item}</option>)}
          </select>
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
            <option value="">Any difficulty</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option>
          </select>
        </div>
        <div className="topic-grid" aria-label="Quick practice topics">
          {["Bluffing", "Bluff catching", "Drawing hands", "Value betting", "Short-stack play", "Pot odds", "Position"].map((topic) => (
            <button className={category === topic ? "selected" : ""} key={topic} onClick={() => setCategory(topic)}>{topic}</button>
          ))}
        </div>
        <button className="btn primary large" onClick={() => setStarted(true)}>Start practice session →</button>
      </section>
    </main>
  );
}
