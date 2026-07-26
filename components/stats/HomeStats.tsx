"use client";

import { useEffect, useState } from "react";
import { defaultStats, KEYS, readLocal } from "@/lib/gameStore";
import type { PlayerStatistics } from "@/types/poker";

export function HomeStats() {
  const [stats, setStats] = useState<PlayerStatistics>(defaultStats);
  useEffect(() => {
    const id = window.setTimeout(() => setStats(readLocal(KEYS.stats, defaultStats)), 0);
    return () => window.clearTimeout(id);
  }, []);
  const accuracy = stats.totalHands ? Math.round((stats.correctDecisions / stats.totalHands) * 100) : 0;
  return (
    <div className="home-stats">
      <span className="eyebrow">Your form</span>
      <div><strong>{stats.totalHands}</strong><small>Hands</small></div>
      <div><strong>{accuracy}%</strong><small>Accuracy</small></div>
      <div><strong>{stats.longestStreak}</strong><small>Best streak</small></div>
      <a href="/stats">View stats →</a>
    </div>
  );
}
