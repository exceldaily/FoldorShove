"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PokerTable } from "./PokerTable";
import { DecisionResult } from "@/components/results/DecisionResult";
import { SettingsPanel } from "./SettingsPanel";
import { Tutorial } from "./Tutorial";
import { botById } from "@/data/botProfiles";
import { resolveDecision } from "@/engine/bettingEngine";
import { dailySeed, selectScenario, type ScenarioFilters } from "@/engine/scenarioGenerator";
import { KEYS, defaultRun, defaultSettings, defaultStats, readLocal, updateStats, writeLocal } from "@/lib/gameStore";
import type { GameSettings, HandResult, PlayerAction, RunState } from "@/types/poker";

type Mode = "survival" | "practice" | "daily";
const label = (action: PlayerAction) => action === "all-in" ? "All In" : action[0]!.toUpperCase() + action.slice(1);
const hotkeys: Partial<Record<PlayerAction, string>> = { fold: "F", check: "K", call: "C", raise: "R", "all-in": "A" };

export function GameScreen({ mode = "survival", filters = {} }: { mode?: Mode; filters?: ScenarioFilters }) {
  const router = useRouter();
  const [run, setRun] = useState<RunState>(defaultRun);
  const [sessionHand, setSessionHand] = useState(1);
  const [settings, setSettings] = useState<GameSettings>(defaultSettings);
  const [seed, setSeed] = useState(mode === "daily" ? dailySeed() : `${mode}-hand-1`);
  const [result, setResult] = useState<HandResult | null>(null);
  const [raiseAmount, setRaiseAmount] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [timer, setTimer] = useState(20);
  const scenario = useMemo(() => selectScenario(seed, { ...filters, difficulty: filters.difficulty ?? (mode === "survival" ? run.difficulty : undefined) }), [seed, filters, mode, run.difficulty]);
  const bot = botById[scenario.botId];
  const accuracy = run.decisions ? Math.round((run.correct / run.decisions) * 100) : 100;

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (mode === "survival") setRun(readLocal(KEYS.run, defaultRun));
      setSettings(readLocal(KEYS.settings, defaultSettings));
      setShowTutorial(!readLocal(KEYS.tutorial, false) && mode === "survival");
    }, 0);
    return () => window.clearTimeout(id);
  }, [mode]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setRaiseAmount(scenario.raiseSizes?.[0] ?? Math.max(scenario.toCall * 3, Math.round(scenario.pot * 0.66)));
      setTimer(20);
    }, 0);
    return () => window.clearTimeout(id);
  }, [scenario]);

  const act = useCallback((action: PlayerAction) => {
    if (result || !scenario.availableActions.includes(action)) return;
    if (action === "all-in" && settings.confirmAllIn && !window.confirm("Commit the full virtual stack?")) return;
    const resolved = resolveDecision(scenario, action, seed, mode === "practice" ? 10_000 : run.bankroll, raiseAmount);
    const correct = resolved.decision.score >= 75;
    const nextRun: RunState = mode === "practice" ? run : {
      ...run,
      bankroll: resolved.bankrollAfter,
      decisions: run.decisions + 1,
      correct: run.correct + (correct ? 1 : 0),
      streak: correct ? run.streak + 1 : 0,
      bestStreak: Math.max(run.bestStreak, correct ? run.streak + 1 : 0),
      largestPotWon: resolved.delta > 0 ? Math.max(run.largestPotWon, resolved.potAwarded) : run.largestPotWon,
      largestPotLost: resolved.delta < 0 ? Math.max(run.largestPotLost, Math.abs(resolved.delta)) : run.largestPotLost,
      active: resolved.bankrollAfter > 0,
    };
    const previousStats = readLocal(KEYS.stats, defaultStats);
    const nextStats = updateStats(previousStats, resolved, scenario.street, scenario.botId, scenario.category, mode === "practice");
    writeLocal(KEYS.stats, nextStats);
    if (mode === "survival") {
      setRun(nextRun);
      writeLocal(KEYS.run, nextRun);
    }
    if (mode === "daily") {
      const completed = readLocal<Record<string, boolean>>(KEYS.daily, {});
      writeLocal(KEYS.daily, { ...completed, [dailySeed()]: true });
    }
    setResult(resolved);
  }, [mode, raiseAmount, result, run, scenario, seed, settings.confirmAllIn]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement) return;
      const action = Object.entries(hotkeys).find(([, key]) => key?.toLowerCase() === event.key.toLowerCase())?.[0] as PlayerAction | undefined;
      if (action) act(action);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [act]);

  useEffect(() => {
    if (!settings.timer || result || timer <= 0) return;
    const id = window.setInterval(() => setTimer((value) => value - 1), 1000);
    return () => window.clearInterval(id);
  }, [settings.timer, result, timer]);

  useEffect(() => {
    if (!settings.timer || timer !== 0 || result) return;
    const id = window.setTimeout(() => act(scenario.availableActions.includes("check") ? "check" : "fold"), 0);
    return () => window.clearTimeout(id);
  }, [act, result, scenario.availableActions, settings.timer, timer]);

  const nextHand = () => {
    if (mode === "daily") {
      router.push("/");
      return;
    }
    if (mode === "survival" && result?.bankrollAfter === 0) {
      finishRun();
      return;
    }
    const nextNumber = mode === "survival" ? run.handNumber + 1 : sessionHand + 1;
    setSessionHand(nextNumber);
    if (mode === "survival") {
      const difficulty = nextNumber >= 16 ? "Advanced" : nextNumber >= 7 ? "Intermediate" : run.difficulty;
      const nextRun = { ...run, handNumber: nextNumber, difficulty };
      setRun(nextRun);
      writeLocal(KEYS.run, nextRun);
    }
    setSeed(`${mode}-hand-${nextNumber}-${result?.scenarioId ?? "next"}`);
    setResult(null);
  };

  const finishRun = () => {
    writeLocal(KEYS.lastRun, { ...run, active: false, endedAt: new Date().toISOString() });
    writeLocal(KEYS.run, { ...defaultRun });
    router.push("/results");
  };

  const saveSettings = (next: GameSettings) => {
    setSettings(next);
    writeLocal(KEYS.settings, next);
  };

  const resetProgress = () => {
    if (!window.confirm("Reset all Fold or Shove progress on this device?")) return;
    Object.values(KEYS).forEach((key) => window.localStorage.removeItem(key));
    setRun(defaultRun);
    setSettings(defaultSettings);
    setShowSettings(false);
  };

  return (
    <main className={`game-shell ${settings.reducedMotion || settings.animationSpeed === "off" ? "no-motion" : ""} ${settings.fourColorDeck ? "four-color" : ""}`}>
      <div className="game-topbar">
        <div className="run-metric bankroll"><span>{mode === "practice" ? "Practice stack" : "Bankroll"}</span><strong>${(mode === "practice" ? 10_000 : run.bankroll).toLocaleString()}</strong></div>
        <div className="run-stats">
          <span>HAND <b>{mode === "daily" ? "DAILY" : String(mode === "survival" ? run.handNumber : sessionHand).padStart(2, "0")}</b></span>
          <span>STREAK <b>{run.streak}</b></span>
          <span>ACCURACY <b>{accuracy}%</b></span>
          <span>LEVEL <b>{run.difficulty}</b></span>
        </div>
        <div className="game-controls">
          {settings.timer && <span className={`timer ${timer <= 5 ? "urgent" : ""}`}>0:{String(timer).padStart(2, "0")}</span>}
          <button className="icon-btn" onClick={() => setShowSettings(true)} aria-label="Open settings">⚙</button>
          {mode === "survival" && <button className="quit-btn" onClick={finishRun}>Quit run</button>}
        </div>
      </div>
      <div className="game-content">
        <aside className="intel-panel">
          <span className="eyebrow">Opponent intel</span>
          <div className="bot-card">
            <div className="avatar large">{bot.initials}</div>
            <h2>{bot.name}</h2>
            <p>{bot.description}</p>
            <div className="trait"><span>Aggression</span><i><b style={{ width: `${bot.aggression}%` }} /></i><em>{bot.aggression}</em></div>
            <div className="trait"><span>Bluff rate</span><i><b style={{ width: `${bot.bluffFrequency}%` }} /></i><em>{bot.bluffFrequency}</em></div>
            <div className="trait"><span>Tightness</span><i><b style={{ width: `${bot.tightness}%` }} /></i><em>{bot.tightness}</em></div>
          </div>
          <div className="position-card">
            <span className="eyebrow">Situation</span>
            <dl>
              <div><dt>Blinds</dt><dd>{scenario.blinds}</dd></div>
              <div><dt>Position</dt><dd>{scenario.playerPosition}</dd></div>
              <div><dt>Category</dt><dd>{scenario.category}</dd></div>
              <div><dt>Seed</dt><dd className="mono">{seed}</dd></div>
            </dl>
          </div>
        </aside>
        <div className="table-column">
          <PokerTable scenario={scenario} />
          <section className="decision-dock" aria-label="Choose your action">
            <div className="decision-context">
              <div><span>TO CALL</span><strong>${scenario.toCall.toLocaleString()}</strong></div>
              {settings.showPotOdds && scenario.toCall > 0 && <p>You need <b>{Math.round((scenario.toCall / (scenario.pot + scenario.toCall * 2)) * 100)}% equity</b> to call.</p>}
              {settings.beginnerHints && <p className="hint">Hint: Consider {bot.name.toLowerCase()}’s {bot.bluffFrequency > 50 ? "wide bluffing range" : "value-heavy range"}.</p>}
            </div>
            {scenario.availableActions.includes("raise") && (
              <div className="raise-control">
                <label htmlFor="raise-size">Raise size <strong>${raiseAmount.toLocaleString()}</strong></label>
                <input id="raise-size" type="range" min={Math.max(scenario.toCall * 2, scenario.raiseSizes?.[0] ?? 0)} max={scenario.playerStack} step={50} value={raiseAmount} onChange={(event) => setRaiseAmount(Number(event.target.value))} />
                <div>{(scenario.raiseSizes ?? []).slice(0, 4).map((size) => <button key={size} onClick={() => setRaiseAmount(size)}>${size.toLocaleString()}</button>)}</div>
              </div>
            )}
            <div className="action-grid">
              {scenario.availableActions.map((action) => (
                <button className={`action-btn ${action}`} data-testid={`action-${action}`} key={action} onClick={() => act(action)}>
                  <span>{label(action)}</span><kbd>{hotkeys[action]}</kbd>
                </button>
              ))}
            </div>
          </section>
        </div>
        <aside className="history-panel">
          <span className="eyebrow">Action history</span>
          <ol>
            {scenario.history.map((item, index) => (
              <li key={`${item.street}-${index}`}><i>{index + 1}</i><div><span>{item.actor}</span><strong>{item.action}{item.amount ? ` · $${item.amount.toLocaleString()}` : ""}</strong><small>{item.street}</small></div></li>
            ))}
            <li className="current"><i>?</i><div><span>Your decision</span><strong>What’s the move?</strong><small>{scenario.street}</small></div></li>
          </ol>
          <div className="range-note"><span className="eyebrow">Likely range</span><p>{scenario.opponentRange}</p></div>
        </aside>
      </div>
      {result && <DecisionResult result={result} scenario={scenario} onNext={nextHand} />}
      {showSettings && <SettingsPanel settings={settings} onChange={saveSettings} onClose={() => setShowSettings(false)} onReset={resetProgress} />}
      {showTutorial && <Tutorial onComplete={() => { setShowTutorial(false); writeLocal(KEYS.tutorial, true); }} />}
    </main>
  );
}
