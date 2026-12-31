"use client";

import { useEffect, useState } from "react";
import { achievements } from "@/data/achievements";
import { botById } from "@/data/botProfiles";
import { defaultStats, KEYS, readLocal } from "@/lib/gameStore";
import { defaultGameData, loadGameData } from "@/lib/progressionStore";
import type { PlayerStatistics } from "@/types/poker";
import type { PersistedGameData } from "@/types/progression";

const percent = (correct: number, played: number) => played ? Math.round((correct / played) * 100) : 0;

export function StatsDashboard() {
  const [stats, setStats] = useState<PlayerStatistics>(defaultStats);
  const [progression, setProgression] = useState<PersistedGameData>(defaultGameData());
  useEffect(() => {
    const id = window.setTimeout(() => {
      setStats(readLocal(KEYS.stats, defaultStats));
      setProgression(loadGameData());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  const accuracy = percent(stats.correctDecisions, stats.totalDecisions);
  const categories = Object.entries(stats.byCategory).sort((a, b) => b[1].played - a[1].played);
  const completedRuns = progression.campaignProgress.totalCampaignRuns;
  const averageMastery = completedRuns ? Math.round(progression.campaignProgress.totalMasteryScore / completedRuns) : 0;
  const missionCompletions = progression.campaignRuns.filter((run) => run.mission.completed).length;
  const missionRate = completedRuns ? Math.round(missionCompletions / completedRuns * 100) : 0;
  const gradeCounts = ["S", "A", "B", "C", "D", "F"].map((grade) => ({
    grade,
    count: progression.campaignRuns.filter((run) => run.grade === grade).length,
  }));
  return (
    <main className="page-shell stats-page">
      <div className="page-intro split">
        <div><span className="eyebrow">Performance room</span><h1>Your decisions, exposed.</h1><p>Results measure decision quality—not whether the river cooperated.</p></div>
        <div className="level-card"><span>LEVEL {stats.level}</span><strong>{stats.xp % 500}<small>/ 500 XP</small></strong><i><b style={{ width: `${(stats.xp % 500) / 5}%` }} /></i></div>
      </div>
      <section className="metric-grid">
        <article><span>Total hands</span><strong>{stats.totalHands}</strong><small>{stats.totalDecisions} street decisions</small></article>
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
            <div><strong>{stats.strongDecisions}</strong><span>Strong</span></div>
            <div><strong>{stats.acceptableDecisions}</strong><span>Acceptable</span></div>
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
      <section className="progression-stats">
        <article><span>CAMPAIGN TABLES</span><strong>{progression.campaignProgress.completedTableIds.length}/5</strong><small>{completedRuns} attempts</small></article>
        <article><span>TOTAL MASTERY</span><strong>{progression.campaignProgress.totalMasteryScore.toLocaleString()}</strong><small>{averageMastery.toLocaleString()} average</small></article>
        <article><span>MISSIONS</span><strong>{missionRate}%</strong><small>{missionCompletions} run missions completed</small></article>
        <article><span>CHALLENGES</span><strong>{progression.dailyResults.filter((item) => item.official).length + progression.weeklyResults.filter((item) => item.official).length}</strong><small>official scores</small></article>
      </section>
      <div className="stats-columns">
        <section className="stat-card">
          <header><div><span className="eyebrow">Campaign grades</span><h2>Run grade distribution</h2></div></header>
          <div className="quality-row">{gradeCounts.map((item) => <div key={item.grade}><strong>{item.count}</strong><span>{item.grade}</span></div>)}</div>
        </section>
        <section className="stat-card">
          <header><div><span className="eyebrow">Challenge history</span><h2>Official seeded results</h2></div></header>
          <div className="category-table">
            {[...progression.dailyResults.filter((item) => item.official), ...progression.weeklyResults.filter((item) => item.official)]
              .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
              .slice(0, 6)
              .map((item) => <div key={item.id}><span>{item.challengeType === "daily" ? item.date : item.week}</span><strong>{item.masteryScore.toLocaleString()}</strong><small>{item.accuracy}% · Grade {item.grade}</small></div>)}
            {!progression.dailyResults.some((item) => item.official) && !progression.weeklyResults.some((item) => item.official) && <p>No official challenge scores yet.</p>}
          </div>
        </section>
      </div>
      <section className="stat-card opponent-mastery-grid">
        <header><div><span className="eyebrow">Opponent mastery</span><h2>Build reads over meaningful samples</h2></div></header>
        <div>{Object.values(progression.opponentMastery).map((mastery) => {
          const opponentAccuracy = percent(mastery.correctDecisions, mastery.decisions);
          const mistake = Object.entries(mastery.mistakeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "No leak yet";
          return <article key={mastery.opponentId}><span className={`mastery-rank ${mastery.rank.toLowerCase()}`}>{mastery.rank}</span><h3>{botById[mastery.opponentId].name}</h3><strong>{opponentAccuracy}%</strong><small>{mastery.handsPlayed} hands · {mastery.masteryScore.toLocaleString()} mastery</small><p>Common mistake: {mistake}</p></article>;
        })}</div>
      </section>
      <section className="stat-card history-table" id="history">
        <header><div><span className="eyebrow">Recent hands</span><h2>Hand history</h2></div></header>
        {stats.recentHands.length ? (
          <div className="table-scroll" role="region" aria-label="Hand history table" tabIndex={0}><table><thead><tr><th>Played</th><th>Seed</th><th>Action</th><th>Score</th><th>Outcome</th><th>Chips</th></tr></thead>
            <tbody>{stats.recentHands.map((hand) => <tr key={`${hand.playedAt}-${hand.seed}`}><td>{new Date(hand.playedAt).toLocaleDateString()}</td><td className="mono">{hand.seed}</td><td>{hand.decision.selectedAction}</td><td><span className={`rating-pill ${hand.decision.rating.toLowerCase()}`}>{hand.decision.rating}</span></td><td>{hand.winner}</td><td className={hand.delta >= 0 ? "positive" : "negative"}>{hand.delta >= 0 ? "+" : ""}${hand.delta.toLocaleString()}</td></tr>)}</tbody>
          </table></div>
        ) : <p className="empty-state">No hands yet. Start a run to build your history.</p>}
      </section>
    </main>
  );
}
