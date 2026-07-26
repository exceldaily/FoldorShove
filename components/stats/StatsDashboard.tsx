"use client";

import { useEffect, useState } from "react";
import { achievements } from "@/data/achievements";
import { botById } from "@/data/botProfiles";
import { defaultStats, KEYS, readLocal } from "@/lib/gameStore";
import type { PlayerStatistics } from "@/types/poker";

const percent = (correct: number, played: number) => played ? Math.round((correct / played) * 100) : 0;

export function StatsDashboard() {
  const [stats, setStats] = useState<PlayerStatistics>(defaultStats);
  useEffect(() => {
    const id = window.setTimeout(() => setStats(readLocal(KEYS.stats, defaultStats)), 0);
    return () => window.clearTimeout(id);
  }, []);
  const accuracy = percent(stats.correctDecisions, stats.totalHands);
  const categories = Object.entries(stats.byCategory).sort((a, b) => b[1].played - a[1].played);
  return (
    <main className="page-shell stats-page">
      <div className="page-intro split">
        <div><span className="eyebrow">Performance room</span><h1>Your decisions, exposed.</h1><p>Results measure decision quality—not whether the river cooperated.</p></div>
        <div className="level-card"><span>LEVEL {stats.level}</span><strong>{stats.xp % 500}<small>/ 500 XP</small></strong><i><b style={{ width: `${(stats.xp % 500) / 5}%` }} /></i></div>
      </div>
      <section className="metric-grid">
        <article><span>Total hands</span><strong>{stats.totalHands}</strong><small>lifetime decisions</small></article>
        <article className="accent"><span>Overall accuracy</span><strong>{accuracy}%</strong><small>strong or better</small></article>
        <article><span>Bankroll high</span><strong>${stats.bankrollHighScore.toLocaleString()}</strong><small>virtual chips</small></article>
        <article><span>Longest streak</span><strong>{stats.longestStreak}</strong><small>correct decisions</small></article>
      </section>
      <div className="stats-columns">
        <section className="stat-card">
          <header><div><span className="eyebrow">By street</span><h2>Where you make the money</h2></div></header>
          <div className="bar-list">
            {Object.entries(stats.byStreet).map(([street, value]) => {
              const score = percent(value.correct, value.played);
              return <div key={street}><span>{street}</span><i><b style={{ width: `${score}%` }} /></i><strong>{score}%</strong><small>{value.played} hands</small></div>;
            })}
          </div>
        </section>
        <section className="stat-card">
          <header><div><span className="eyebrow">By opponent</span><h2>Profile your leaks</h2></div></header>
          <div className="bar-list">
            {Object.entries(stats.byOpponent).map(([id, value]) => {
              const score = percent(value.correct, value.played);
              return <div key={id}><span>{botById[id as keyof typeof botById].name}</span><i><b style={{ width: `${score}%` }} /></i><strong>{score}%</strong><small>{value.played} hands</small></div>;
            })}
          </div>
        </section>
      </div>
      <div className="stats-columns">
        <section className="stat-card">
          <header><div><span className="eyebrow">Decision mix</span><h2>Quality distribution</h2></div></header>
          <div className="quality-row">
            <div><strong>{stats.optimalDecisions}</strong><span>Optimal</span></div>
            <div><strong>{Math.max(0, stats.correctDecisions - stats.optimalDecisions)}</strong><span>Strong</span></div>
            <div><strong>{stats.questionableDecisions}</strong><span>Questionable</span></div>
            <div><strong>{stats.poorDecisions}</strong><span>Poor</span></div>
          </div>
          <div className="category-table">
            {categories.length ? categories.slice(0, 6).map(([name, value]) => <div key={name}><span>{name}</span><strong>{percent(value.correct, value.played)}%</strong><small>{value.played} spots</small></div>) : <p>Play a few hands to reveal your strongest and weakest concepts.</p>}
          </div>
        </section>
        <section className="stat-card">
          <header><div><span className="eyebrow">Progression</span><h2>Achievements</h2></div><span>{stats.achievements.length}/{achievements.length}</span></header>
          <div className="achievement-list">
            {achievements.slice(0, 6).map((achievement) => {
              const unlocked = stats.achievements.includes(achievement.id);
              return <div className={unlocked ? "unlocked" : ""} key={achievement.id}><i>{unlocked ? "✓" : "·"}</i><span><strong>{achievement.name}</strong><small>{achievement.description}</small></span></div>;
            })}
          </div>
        </section>
      </div>
      <section className="stat-card history-table">
        <header><div><span className="eyebrow">Recent hands</span><h2>Hand history</h2></div></header>
        {stats.recentHands.length ? (
          <div className="table-scroll"><table><thead><tr><th>Played</th><th>Seed</th><th>Action</th><th>Score</th><th>Outcome</th><th>Chips</th></tr></thead>
            <tbody>{stats.recentHands.map((hand) => <tr key={`${hand.playedAt}-${hand.seed}`}><td>{new Date(hand.playedAt).toLocaleDateString()}</td><td className="mono">{hand.seed}</td><td>{hand.decision.selectedAction}</td><td><span className={`rating-pill ${hand.decision.rating.toLowerCase()}`}>{hand.decision.rating}</span></td><td>{hand.winner}</td><td className={hand.delta >= 0 ? "positive" : "negative"}>{hand.delta >= 0 ? "+" : ""}${hand.delta.toLocaleString()}</td></tr>)}</tbody>
          </table></div>
        ) : <p className="empty-state">No hands yet. Start a run to build your history.</p>}
      </section>
    </main>
  );
}
