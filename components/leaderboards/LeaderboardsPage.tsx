"use client";

import { useEffect, useState } from "react";
import { botById } from "@/data/botProfiles";
import { createDailyChallenge, createWeeklyChallenge } from "@/engine/challengeEngine";
import { gradeForMastery } from "@/engine/campaignEngine";
import { leaderboardRepository } from "@/lib/leaderboardRepository";
import { loadGameData } from "@/lib/progressionStore";
import type { LeaderboardCategory, LeaderboardEntry } from "@/types/progression";

const tabs: { id: LeaderboardCategory; label: string }[] = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "campaign", label: "Campaign" },
  { id: "opponent", label: "Opponent Mastery" },
];

export function LeaderboardsPage() {
  const [category, setCategory] = useState<LeaderboardCategory>("daily");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  useEffect(() => {
    let active = true;
    const period = category === "daily"
      ? createDailyChallenge().date
      : category === "weekly"
        ? createWeeklyChallenge().week
        : category === "campaign" ? "all-time" : undefined;
    if (category === "opponent") {
      const data = loadGameData();
      const opponentEntries: LeaderboardEntry[] = Object.values(data.opponentMastery).map((mastery): LeaderboardEntry => {
        const accuracy = mastery.decisions ? Math.round(mastery.correctDecisions / mastery.decisions * 100) : 0;
        return {
          id: `opponent-${mastery.opponentId}`,
          category: "opponent",
          period: mastery.opponentId,
          displayName: `You · ${botById[mastery.opponentId].name}`,
          masteryScore: mastery.masteryScore,
          accuracy,
          endingBankroll: 0,
          bestStreak: mastery.bestStreak,
          averageDecisionTime: 0,
          grade: gradeForMastery(mastery.masteryScore),
          opponentId: mastery.opponentId,
          isCurrentPlayer: true,
          createdAt: new Date(0).toISOString(),
        };
      }).sort((a, b) => b.masteryScore - a.masteryScore);
      const id = window.setTimeout(() => setEntries(opponentEntries), 0);
      return () => window.clearTimeout(id);
    }
    leaderboardRepository.list(category, period).then((rows) => {
      if (active) setEntries(rows);
    });
    return () => { active = false; };
  }, [category]);

  return (
    <main className="page-shell leaderboards-page">
      <div className="page-intro split">
        <div><span className="eyebrow">Decision room rankings</span><h1>Mastery leads. Speed only breaks ties.</h1><p>Scores weight strategic quality above difficulty, streaks, and bankroll performance. Demo rows are labeled and are not live player data.</p></div>
        <div className="leaderboard-rule"><span>RANK ORDER</span><ol><li>Mastery Score</li><li>Accuracy</li><li>Ending bankroll</li><li>Decision time</li></ol></div>
      </div>
      <div className="leaderboard-tabs" role="group" aria-label="Leaderboard type">
        {tabs.map((tab) => <button aria-pressed={category === tab.id} className={category === tab.id ? "active" : ""} onClick={() => setCategory(tab.id)} key={tab.id}>{tab.label}</button>)}
      </div>
      <section className="leaderboard-card">
        <header><span>{tabs.find((tab) => tab.id === category)?.label}</span><small>{category === "opponent" ? "Your local mastery by opponent" : "Local development leaderboard"}</small></header>
        <div className="table-scroll" role="region" aria-label="Leaderboard table" tabIndex={0}>
          <table>
            <thead><tr><th>Rank</th><th>Player</th><th>Mastery</th><th>Accuracy</th><th>{category === "opponent" ? "Opponent" : "Bankroll"}</th><th>Streak</th><th>Grade</th><th>Period</th></tr></thead>
            <tbody>
              {entries.map((entry, index) => (
                <tr className={entry.isCurrentPlayer ? "current-player" : ""} key={entry.id}>
                  <td><strong>#{index + 1}</strong></td>
                  <td>{entry.displayName}{entry.isDemo && <small className="demo-label">DEMO</small>}</td>
                  <td><strong>{entry.masteryScore.toLocaleString()}</strong></td>
                  <td>{entry.accuracy}%</td>
                  <td>{category === "opponent" && entry.opponentId ? botById[entry.opponentId].name : `$${entry.endingBankroll.toLocaleString()}`}</td>
                  <td>{entry.bestStreak}</td>
                  <td><span className="leaderboard-grade">{entry.grade}</span></td>
                  <td>{entry.period}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
