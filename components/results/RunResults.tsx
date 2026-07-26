"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { defaultRun, KEYS, readLocal } from "@/lib/gameStore";
import type { RunState } from "@/types/poker";

export function RunResults() {
  const [run, setRun] = useState<RunState>(defaultRun);
  useEffect(() => {
    const id = window.setTimeout(() => setRun(readLocal(KEYS.lastRun, defaultRun)), 0);
    return () => window.clearTimeout(id);
  }, []);
  const accuracy = run.decisions ? Math.round((run.correct / run.decisions) * 100) : 0;
  return (
    <main className="page-shell results-page">
      <section className="run-summary">
        <span className="eyebrow">Run complete</span>
        <h1>You protected the process.</h1>
        <p>The cards are noise. These are the decisions you controlled.</p>
        <div className="bankroll-result"><span>${run.startingBankroll.toLocaleString()}<small>START</small></span><i>→</i><strong>${run.bankroll.toLocaleString()}<small>FINISH</small></strong></div>
      </section>
      <section className="metric-grid">
        <article><span>Hands played</span><strong>{run.decisions}</strong><small>in this run</small></article>
        <article className="accent"><span>Accuracy</span><strong>{accuracy}%</strong><small>strong or better</small></article>
        <article><span>Best streak</span><strong>{run.bestStreak}</strong><small>correct decisions</small></article>
        <article><span>Net chips</span><strong className={run.bankroll >= run.startingBankroll ? "positive" : "negative"}>{run.bankroll >= run.startingBankroll ? "+" : ""}${(run.bankroll - run.startingBankroll).toLocaleString()}</strong><small>virtual only</small></article>
      </section>
      <section className="results-detail">
        <div><span>Largest pot won</span><strong>${run.largestPotWon.toLocaleString()}</strong></div>
        <div><span>Largest loss</span><strong>${run.largestPotLost.toLocaleString()}</strong></div>
        <div><span>Strongest category</span><strong>Position</strong></div>
        <div><span>Next focus</span><strong>River bluff catches</strong></div>
      </section>
      <div className="center-actions"><Link className="btn primary large" href="/play">Restart run →</Link><Link className="btn ghost large" href="/practice">Practice weaknesses</Link></div>
    </main>
  );
}
