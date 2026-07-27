"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createDailyChallenge, createWeeklyChallenge, millisecondsUntilNextWeek } from "@/engine/challengeEngine";
import { loadGameData } from "@/lib/progressionStore";
import { GameScreen } from "@/components/game/GameScreen";

export function ChallengeMode({ type }: { type: "daily" | "weekly" }) {
  const [started, setStarted] = useState(false);
  const [hasOfficial, setHasOfficial] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const challenge = useMemo(() => type === "daily" ? createDailyChallenge(now) : createWeeklyChallenge(now), [now, type]);

  useEffect(() => {
    const loadId = window.setTimeout(() => {
      const data = loadGameData();
      setHasOfficial(type === "daily"
        ? data.dailyResults.some((result) => result.date === challenge.id && result.official)
        : data.weeklyResults.some((result) => result.week === challenge.id && result.official));
    }, 0);
    if (type !== "weekly") return () => window.clearTimeout(loadId);
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => {
      window.clearTimeout(loadId);
      window.clearInterval(id);
    };
  }, [challenge.id, type]);

  if (started) return <GameScreen mode={type} />;

  const remaining = millisecondsUntilNextWeek(now);
  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining % 86_400_000) / 3_600_000);

  return (
    <main className="page-shell challenge-page">
      <section className="challenge-hero">
        <span className="eyebrow">{type === "daily" ? "Daily Challenge" : "Weekly Challenge"}</span>
        <h1>{type === "daily" ? "Ten hands. One shared deal sequence." : "Thirty hands. A full-week test."}</h1>
        <p>Every player receives the same deterministic sequence. Strategic quality leads the ranking; decision time is only the final tie-breaker.</p>
        <div className="challenge-seed"><span>OFFICIAL SEED</span><strong>{challenge.seed}</strong></div>
        {type === "weekly" && <div className="challenge-countdown"><span>NEXT WEEKLY DEAL</span><strong>{days}d {hours}h</strong></div>}
      </section>
      <section className="challenge-rules">
        <article><span>HANDS</span><strong>{challenge.handCount}</strong><small>seeded scenarios</small></article>
        <article><span>RANKED BY</span><strong>Mastery</strong><small>then accuracy and bankroll</small></article>
        <article><span>ATTEMPT</span><strong>{hasOfficial ? "Practice" : "Official"}</strong><small>{hasOfficial ? "official score already locked" : "one scored result"}</small></article>
      </section>
      <button className="btn primary large challenge-start" onClick={() => setStarted(true)}>
        {hasOfficial ? "Replay as practice" : `Start ${type} challenge`} →
      </button>
      <p className="challenge-note">Replays never overwrite an official result.</p>
      <Link className="challenge-switch" href={type === "daily" ? "/weekly" : "/daily"}>
        View the {type === "daily" ? "Weekly" : "Daily"} Challenge →
      </Link>
    </main>
  );
}
