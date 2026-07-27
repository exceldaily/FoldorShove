"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { campaignTableById, campaignTables } from "@/data/campaignTables";
import { missionById } from "@/data/missions";
import { createCampaignRun } from "@/engine/campaignEngine";
import { calculateAccuracy, isCorrectDecision } from "@/engine/scoring";
import { loadGameData, saveGameData } from "@/lib/progressionStore";
import type { CampaignRun, PersistedGameData } from "@/types/progression";

function categorySummary(run: CampaignRun) {
  const totals = new Map<string, { decisions: number; correct: number }>();
  run.decisionHistory.forEach((record) => {
    const item = totals.get(record.category) ?? { decisions: 0, correct: 0 };
    item.decisions += 1;
    item.correct += isCorrectDecision(record.review.decision) ? 1 : 0;
    totals.set(record.category, item);
  });
  const sorted = [...totals.entries()].sort((a, b) => {
    const aScore = a[1].correct / Math.max(1, a[1].decisions);
    const bScore = b[1].correct / Math.max(1, b[1].decisions);
    return bScore - aScore;
  });
  return { strongest: sorted[0]?.[0] ?? "Not enough decisions", weakest: sorted.at(-1)?.[0] ?? "Not enough decisions" };
}

export function RunResults() {
  const router = useRouter();
  const [data, setData] = useState<PersistedGameData | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setData(loadGameData()), 0);
    return () => window.clearTimeout(id);
  }, []);
  const run = data?.lastCampaignRun ?? null;
  const categories = useMemo(() => run ? categorySummary(run) : null, [run]);

  if (!run) {
    return (
      <main className="page-shell results-page">
        <section className="run-summary"><span className="eyebrow">No completed run</span><h1>Your next climb starts at the first table.</h1></section>
        <div className="center-actions"><Link className="btn primary large" href="/campaign">Open campaign →</Link></div>
      </main>
    );
  }

  const table = campaignTableById[run.tableId];
  const mission = missionById[run.mission.missionId];
  const accuracy = calculateAccuracy(run.correct, run.decisions, 0);
  const mastery = run.mastery!;
  const currentIndex = campaignTables.findIndex((item) => item.id === run.tableId);
  const nextTable = campaignTables[currentIndex + 1];
  const xpEarned = Math.round(run.decisionScoreTotal / 2) + (run.mission.completed ? mission?.xpReward ?? 0 : 0);
  const resultLabel = run.status === "cleared" ? "Table cleared" : run.status === "abandoned" ? "Run abandoned" : "Table failed";

  const startTable = (tableId: string) => {
    if (!data) return;
    const selected = campaignTableById[tableId];
    const nonce = globalThis.crypto.randomUUID();
    const nextRun = createCampaignRun(selected, `campaign-${tableId}-${nonce}`);
    saveGameData({ ...data, activeCampaignRun: nextRun });
    router.push("/play");
  };

  return (
    <main className="page-shell results-page campaign-results">
      <section className={`run-summary result-${run.status}`}>
        <span className="eyebrow">{table.name}</span>
        <div className="grade-lockup"><strong>{run.grade}</strong><div><span>{resultLabel}</span><h1>{run.status === "cleared" ? "You earned the next seat." : "The process still counts."}</h1></div></div>
        <p>{run.status === "cleared" ? "Bankroll and accuracy targets met." : "Poker variance and decision quality are scored separately."}</p>
        <div className="mastery-total"><span>MASTERY SCORE</span><strong>{mastery.total.toLocaleString()}</strong><small>transparent strategic score</small></div>
        <div className="bankroll-result">
          <span>${run.startingBankroll.toLocaleString()}<small>START</small></span>
          <i>→</i>
          <strong>${run.bankroll.toLocaleString()}<small>FINISH</small></strong>
          <em>Target ${run.objective.bankrollTarget.toLocaleString()}</em>
        </div>
      </section>

      <section className="metric-grid">
        <article><span>Hands played</span><strong>{run.handsPlayed}</strong><small>of {run.objective.maximumHands}</small></article>
        <article className="accent"><span>Decision accuracy</span><strong>{accuracy}%</strong><small>required {run.objective.accuracyTarget}%</small></article>
        <article><span>Best strong streak</span><strong>{run.bestStrongDecisionStreak}</strong><small>Strong or Optimal</small></article>
        <article><span>XP earned</span><strong>+{xpEarned}</strong><small>including mission reward</small></article>
      </section>

      <div className="results-columns">
        <section className="stat-card score-breakdown">
          <header><div><span className="eyebrow">Score breakdown</span><h2>How mastery was earned</h2></div></header>
          {[
            ["Decision quality", mastery.decisionPoints, "6,000 max"],
            ["Table difficulty", mastery.difficultyPoints, "2,000 max"],
            ["Strong streak", mastery.streakPoints, "1,000 max"],
            ["Bankroll performance", mastery.bankrollPoints, "1,000 max"],
            ["Mission bonus", mastery.missionBonus, "400 max"],
          ].map(([label, points, note]) => (
            <div key={String(label)}><span>{label}<small>{note}</small></span><strong>{Number(points).toLocaleString()}</strong></div>
          ))}
          <footer><span>FINAL MASTERY SCORE</span><strong>{mastery.total.toLocaleString()}</strong></footer>
        </section>

        <section className="stat-card mission-result">
          <header><div><span className="eyebrow">Run mission</span><h2>{mission?.title}</h2></div><span className={run.mission.completed ? "mission-complete" : ""}>{run.mission.completed ? "COMPLETE" : "INCOMPLETE"}</span></header>
          <p>{mission?.description}</p>
          <div><i><b style={{ width: `${Math.min(100, run.mission.current / Math.max(1, run.mission.target) * 100)}%` }} /></i><strong>{run.mission.current} / {run.mission.target}</strong></div>
          <small>{run.mission.completed ? `+${mission?.masteryBonus} mastery · +${mission?.xpReward} XP` : "No penalty. Missions never override the correct poker action."}</small>
        </section>
      </div>

      <div className="results-columns">
        <section className="stat-card">
          <header><div><span className="eyebrow">Decision ratings</span><h2>Your full run distribution</h2></div></header>
          <div className="quality-row">
            {Object.entries(run.decisionRatingCounts).map(([rating, count]) => <div key={rating}><strong>{count}</strong><span>{rating}</span></div>)}
          </div>
        </section>
        <section className="stat-card results-detail">
          <div><span>Strongest category</span><strong>{categories?.strongest}</strong></div>
          <div><span>Biggest mistake category</span><strong>{categories?.weakest}</strong></div>
          <div><span>Largest pot won</span><strong>${run.largestPotWon.toLocaleString()}</strong></div>
          <div><span>Largest loss</span><strong>${run.largestPotLost.toLocaleString()}</strong></div>
        </section>
      </div>

      {run.status === "cleared" && nextTable && (
        <section className="unlock-banner"><span>NEW TABLE UNLOCKED</span><h2>{nextTable.name}</h2><p>{nextTable.difficulty} · ${nextTable.startingBankroll.toLocaleString()} starting bankroll</p></section>
      )}

      <div className="center-actions results-actions">
        <button className="btn primary large" onClick={() => startTable(run.tableId)}>Play again</button>
        {run.status === "cleared" && nextTable && <button className="btn secondary large" onClick={() => startTable(nextTable.id)}>Next table →</button>}
        <Link className="btn ghost large" href="/practice">Practice weaknesses</Link>
        <Link className="btn ghost large" href="/stats#history">View hand history</Link>
        <Link className="btn ghost large" href="/campaign">Return to campaign</Link>
      </div>
    </main>
  );
}
