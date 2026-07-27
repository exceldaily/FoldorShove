"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadGameData } from "@/lib/progressionStore";
import type { DailyChallengeResult, WeeklyChallengeResult } from "@/types/progression";

export function ChallengeResults() {
  const [result, setResult] = useState<DailyChallengeResult | WeeklyChallengeResult | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setResult(loadGameData().lastChallengeResult), 0);
    return () => window.clearTimeout(id);
  }, []);
  if (!result) {
    return <main className="page-shell results-page"><section className="run-summary"><h1>No challenge result yet.</h1></section><div className="center-actions"><Link className="btn primary" href="/daily">Play Daily</Link></div></main>;
  }
  const route = result.challengeType === "daily" ? "/daily" : "/weekly";
  return (
    <main className="page-shell results-page challenge-results">
      <section className="run-summary">
        <span className="eyebrow">{result.challengeType} challenge · {result.official ? "Official result" : "Practice replay"}</span>
        <div className="grade-lockup"><strong>{result.grade}</strong><div><span>{result.seed}</span><h1>Challenge complete.</h1></div></div>
        <div className="mastery-total"><span>MASTERY SCORE</span><strong>{result.masteryScore.toLocaleString()}</strong></div>
      </section>
      <section className="metric-grid">
        <article className="accent"><span>Accuracy</span><strong>{result.accuracy}%</strong><small>strategically correct</small></article>
        <article><span>Ending bankroll</span><strong>${result.endingBankroll.toLocaleString()}</strong><small>virtual chips</small></article>
        <article><span>Best streak</span><strong>{result.bestStreak}</strong><small>Strong or Optimal</small></article>
        <article><span>Average decision</span><strong>{(result.averageDecisionTime / 1000).toFixed(1)}s</strong><small>tie-break only</small></article>
      </section>
      {!result.official && <p className="practice-result-note">Practice result — your locked official score was not changed.</p>}
      <div className="center-actions">
        <Link className="btn primary large" href={route}>Play again</Link>
        <Link className="btn secondary large" href="/leaderboards">View leaderboards</Link>
        <Link className="btn ghost large" href="/campaign">Return to campaign</Link>
      </div>
    </main>
  );
}
