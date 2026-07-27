"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PokerTable } from "./PokerTable";
import { DecisionResult } from "@/components/results/DecisionResult";
import { SettingsPanel } from "./SettingsPanel";
import { Tutorial } from "./Tutorial";
import { botById } from "@/data/botProfiles";
import { buildRunoutStages } from "@/engine/runout";
import { scenarioRequiredEquity } from "@/engine/decisionEngine";
import { createRandomHand, playRandomAction, type RandomHandState } from "@/engine/randomHandEngine";
import { dailySeed, type ScenarioFilters } from "@/engine/scenarioGenerator";
import { KEYS, defaultRun, defaultSettings, defaultStats, readLocal, updateStats, writeLocal } from "@/lib/gameStore";
import type { Card, GameSettings, HandResult, PlayerAction, PokerStreet, RunState } from "@/types/poker";

type Mode = "survival" | "practice" | "daily";
const label = (action: PlayerAction, toCall = 0) => action === "all-in"
  ? "All In"
  : action === "raise" && toCall === 0
    ? "Bet"
    : action[0]!.toUpperCase() + action.slice(1);
const hotkeys: Partial<Record<PlayerAction, string>> = { fold: "F", check: "K", call: "C", raise: "R", "all-in": "A" };
const streetOrder: PokerStreet[] = ["preflop", "flop", "turn", "river"];
const freshSeed = (mode: Mode, handNumber: number) => {
  const nonce = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${mode}-hand-${handNumber}-${nonce}`;
};

export function GameScreen({ mode = "survival", filters = {} }: { mode?: Mode; filters?: ScenarioFilters }) {
  const router = useRouter();
  const [run, setRun] = useState<RunState>(defaultRun);
  const [sessionHand, setSessionHand] = useState(1);
  const [settings, setSettings] = useState<GameSettings>(defaultSettings);
  const [seed, setSeed] = useState(mode === "daily" ? dailySeed() : `${mode}-hand-1`);
  const [hand, setHand] = useState<RandomHandState>(() => createRandomHand(
    mode === "daily" ? dailySeed() : `${mode}-hand-1`,
    {
      bankroll: mode === "practice" ? 10_000 : defaultRun.bankroll,
      difficulty: filters.difficulty ?? defaultRun.difficulty,
      botId: filters.botId,
      startStreet: filters.street,
      category: filters.category,
    },
  ));
  const [result, setResult] = useState<HandResult | null>(null);
  const [pendingResult, setPendingResult] = useState<HandResult | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [runoutBoard, setRunoutBoard] = useState<Card[] | null>(null);
  const [runoutStreet, setRunoutStreet] = useState<PokerStreet | null>(null);
  const [runoutStatus, setRunoutStatus] = useState<string | null>(null);
  const [revealedOpponentCards, setRevealedOpponentCards] = useState<[Card, Card] | null>(null);
  const [raiseAmount, setRaiseAmount] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [timer, setTimer] = useState(20);
  const runoutTimers = useRef<number[]>([]);
  const scenario = hand.scenario;
  const bot = botById[scenario.botId];
  const accuracy = run.decisions ? Math.round((run.correct / run.decisions) * 100) : 100;

  useEffect(() => {
    const id = window.setTimeout(() => {
      const loadedRun = mode === "survival" ? readLocal(KEYS.run, defaultRun) : defaultRun;
      if (mode === "survival") setRun(loadedRun);
      setSettings(readLocal(KEYS.settings, defaultSettings));
      setShowTutorial(!readLocal(KEYS.tutorial, false) && mode === "survival");
      const initialSeed = mode === "daily" ? dailySeed() : freshSeed(mode, mode === "survival" ? loadedRun.handNumber : 1);
      setSeed(initialSeed);
      setHand(createRandomHand(initialSeed, {
        bankroll: mode === "practice" ? 10_000 : loadedRun.bankroll,
        difficulty: filters.difficulty ?? loadedRun.difficulty,
        botId: filters.botId,
        startStreet: filters.street,
        category: filters.category,
      }));
    }, 0);
    return () => window.clearTimeout(id);
  }, [filters.botId, filters.category, filters.difficulty, filters.street, mode]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setRaiseAmount(scenario.raiseSizes?.[0] ?? Math.max(scenario.toCall * 3, Math.round(scenario.pot * 0.66)));
      setTimer(20);
    }, 0);
    return () => window.clearTimeout(id);
  }, [scenario]);

  const clearRunoutTimers = useCallback(() => {
    runoutTimers.current.forEach((id) => window.clearTimeout(id));
    runoutTimers.current = [];
  }, []);

  useEffect(() => clearRunoutTimers, [clearRunoutTimers]);

  const act = useCallback((action: PlayerAction) => {
    if (result || pendingResult || isResolving || !scenario.availableActions.includes(action)) return;
    if (action === "all-in" && settings.confirmAllIn && !window.confirm("Commit the full virtual stack?")) return;
    clearRunoutTimers();
    const outcome = playRandomAction(hand, action, seed, mode === "practice" ? 10_000 : run.bankroll, raiseAmount);
    if (outcome.kind === "continue") {
      const transitionDelay = settings.reducedMotion || settings.animationSpeed === "off"
        ? 90
        : settings.animationSpeed === "fast" ? 260 : 460;
      setIsResolving(true);
      setRunoutBoard(outcome.hand.scenario.communityCards);
      setRunoutStreet(outcome.hand.scenario.street);
      setRunoutStatus(outcome.label);
      runoutTimers.current.push(window.setTimeout(() => {
        setHand(outcome.hand);
        setRunoutBoard(null);
        setRunoutStreet(null);
        setRunoutStatus(null);
        setIsResolving(false);
      }, transitionDelay));
      return;
    }
    const resolved = outcome.result;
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
    const stages = buildRunoutStages(scenario, resolved);
    const stageDelay = settings.reducedMotion || settings.animationSpeed === "off"
      ? 90
      : settings.animationSpeed === "fast" ? 360 : 650;
    setIsResolving(true);
    setRunoutBoard([...scenario.communityCards]);
    setRunoutStreet(scenario.street);
    setRunoutStatus("Action locked. Playing out the hand…");
    setRevealedOpponentCards(null);
    stages.forEach((stage, index) => {
      runoutTimers.current.push(window.setTimeout(() => {
        setRunoutBoard(stage.board);
        setRunoutStreet(stage.street);
        setRunoutStatus(stage.label);
        if (stage.revealOpponent) setRevealedOpponentCards(resolved.opponentCards);
      }, stageDelay * (index + 1)));
    });
    runoutTimers.current.push(window.setTimeout(() => {
      setPendingResult(resolved);
      setIsResolving(false);
    }, stageDelay * (stages.length + 1)));
  }, [clearRunoutTimers, hand, isResolving, mode, pendingResult, raiseAmount, result, run, scenario, seed, settings.animationSpeed, settings.confirmAllIn, settings.reducedMotion]);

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
    if (!settings.timer || result || pendingResult || isResolving || timer <= 0) return;
    const id = window.setInterval(() => setTimer((value) => value - 1), 1000);
    return () => window.clearInterval(id);
  }, [settings.timer, result, pendingResult, isResolving, timer]);

  useEffect(() => {
    if (!settings.timer || timer !== 0 || result || pendingResult || isResolving) return;
    const id = window.setTimeout(() => act(scenario.availableActions.includes("check") ? "check" : "fold"), 0);
    return () => window.clearTimeout(id);
  }, [act, isResolving, pendingResult, result, scenario.availableActions, settings.timer, timer]);

  const nextHand = () => {
    const completedResult = result ?? pendingResult;
    if (mode === "daily") {
      router.push("/");
      return;
    }
    if (mode === "survival" && completedResult?.bankrollAfter === 0) {
      finishRun();
      return;
    }
    const nextNumber = mode === "survival" ? run.handNumber + 1 : sessionHand + 1;
    setSessionHand(nextNumber);
    let nextDifficulty = run.difficulty;
    if (mode === "survival") {
      nextDifficulty = nextNumber >= 16 ? "Advanced" : nextNumber >= 7 ? "Intermediate" : run.difficulty;
      const nextRun = { ...run, handNumber: nextNumber, difficulty: nextDifficulty };
      setRun(nextRun);
      writeLocal(KEYS.run, nextRun);
    }
    const nextSeed = freshSeed(mode, nextNumber);
    setSeed(nextSeed);
    setHand(createRandomHand(nextSeed, {
      bankroll: mode === "practice" ? 10_000 : (completedResult?.bankrollAfter ?? run.bankroll),
      difficulty: filters.difficulty ?? nextDifficulty,
      botId: filters.botId,
      startStreet: filters.street,
      category: filters.category,
    }));
    clearRunoutTimers();
    setResult(null);
    setPendingResult(null);
    setIsResolving(false);
    setRunoutBoard(null);
    setRunoutStreet(null);
    setRunoutStatus(null);
    setRevealedOpponentCards(null);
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
    const resetSeed = freshSeed(mode, 1);
    setSeed(resetSeed);
    setHand(createRandomHand(resetSeed, {
      bankroll: mode === "practice" ? 10_000 : defaultRun.bankroll,
      difficulty: filters.difficulty ?? defaultRun.difficulty,
      botId: filters.botId,
      startStreet: filters.street,
      category: filters.category,
    }));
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
          <PokerTable
            scenario={scenario}
            displayBoard={runoutBoard ?? scenario.communityCards}
            displayStreet={runoutStreet ?? scenario.street}
            revealedOpponentCards={revealedOpponentCards}
            status={runoutStatus}
          />
          <section className="decision-dock" aria-label="Choose your action">
            <div className="street-progress" aria-label="Hand progress">
              {streetOrder.map((street) => (
                <span className={`${streetOrder.indexOf(street) < streetOrder.indexOf(scenario.street) ? "complete" : ""} ${street === scenario.street ? "current" : ""}`} key={street}>
                  {streetOrder.indexOf(street) < streetOrder.indexOf(scenario.street) ? "✓" : street === scenario.street ? "●" : "○"} {street}
                </span>
              ))}
            </div>
            <div className="decision-context">
              <div><span>TO CALL</span><strong>${scenario.toCall.toLocaleString()}</strong></div>
              {settings.showPotOdds && scenario.toCall > 0 && <p>You need <b>{Math.round(scenarioRequiredEquity(scenario) * 100)}% equity</b> to call.</p>}
              {settings.beginnerHints && <p className="hint">Hint: Consider {bot.name.toLowerCase()}’s {bot.bluffFrequency > 50 ? "wide bluffing range" : "value-heavy range"}.</p>}
            </div>
            {scenario.availableActions.includes("raise") && (
              <div className="raise-control">
                <label htmlFor="raise-size">{scenario.toCall > 0 ? "Raise" : "Bet"} size <strong>${raiseAmount.toLocaleString()}</strong></label>
                <input id="raise-size" type="range" min={scenario.raiseSizes?.[0] ?? Math.min(scenario.playerStack, Math.max(50, scenario.toCall))} max={scenario.playerStack} step={50} value={raiseAmount} onChange={(event) => setRaiseAmount(Number(event.target.value))} />
                <div>{(scenario.raiseSizes ?? []).slice(0, 4).map((size) => <button key={size} onClick={() => setRaiseAmount(size)}>${size.toLocaleString()}</button>)}</div>
              </div>
            )}
            {pendingResult ? (
              <div className="showdown-hold">
                <div><span>HAND COMPLETE</span><strong>{runoutStatus}</strong><small>The final board and opponent cards stay visible until you’re ready.</small></div>
                <div className="showdown-actions">
                  <button className="btn secondary" data-testid="review-decision" onClick={() => { setResult(pendingResult); setPendingResult(null); }}>Review decision</button>
                  <button className="btn primary" data-testid="next-hand-direct" onClick={nextHand}>Next hand →</button>
                </div>
              </div>
            ) : (
              <div className="action-grid">
                {scenario.availableActions.map((action) => (
                  <button className={`action-btn ${action}`} data-testid={`action-${action}`} disabled={isResolving} key={action} onClick={() => act(action)}>
                    <span>{label(action, scenario.toCall)}</span><kbd>{hotkeys[action]}</kbd>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
        <aside className="history-panel">
          <span className="eyebrow">Action history</span>
          <ol>
            {scenario.history.map((item, index) => (
              <li key={`${item.street}-${index}`}><i>{index + 1}</i><div><span>{item.actor}</span><strong>{item.action}{item.amount ? ` · $${item.amount.toLocaleString()}` : ""}</strong><small>{item.street}</small></div></li>
            ))}
            <li className="current"><i>{isResolving || pendingResult ? "✓" : "?"}</i><div><span>{isResolving ? "Hand in progress" : pendingResult ? "Showdown complete" : "Your decision"}</span><strong>{isResolving || pendingResult ? runoutStatus : "What’s the move?"}</strong><small>{runoutStreet ?? scenario.street}</small></div></li>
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
