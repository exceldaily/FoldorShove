"use client";

import { useState } from "react";
import { PlayingCard } from "@/components/poker/PlayingCard";
import type { HandResult, Scenario } from "@/types/poker";

const actionLabel = (action: string, toCall = 0) => action === "all-in"
  ? "All In"
  : action === "raise" && toCall === 0
    ? "Bet"
    : action[0]!.toUpperCase() + action.slice(1);
const money = (value: number) => `${value >= 0 ? "+" : "−"}$${Math.abs(value).toLocaleString()}`;

export function DecisionResult({ result, scenario, onNext }: {
  result: HandResult;
  scenario: Scenario;
  onNext: () => void;
}) {
  const [showDetails, setShowDetails] = useState(false);
  const luckMismatch = result.decision.score >= 75 && result.winner === "opponent"
    ? "Strong decision. Unlucky result."
    : result.decision.score < 55 && result.winner === "player"
      ? "The hand won, but the decision was weak."
      : null;
  return (
    <div className="result-backdrop" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <article className="result-panel">
        <header>
          <div>
            <span className={`rating-pill ${result.decision.rating.toLowerCase()}`}>{result.decision.rating}</span>
            <h2 id="result-title">Decision reviewed.</h2>
          </div>
          <div className={`delta ${result.delta >= 0 ? "positive" : "negative"}`}>
            {money(result.delta)}<span>virtual chips</span>
          </div>
        </header>
        {luckMismatch && <p className="separation-note">{luckMismatch}</p>}
        <div className="result-grid">
          <section>
            <span className="eyebrow">Decision</span>
            <dl className="result-list">
              <div><dt>Your action</dt><dd>{actionLabel(result.decision.selectedAction, scenario.toCall)}</dd></div>
              <div><dt>Recommended</dt><dd>{actionLabel(result.decision.recommendedAction, scenario.toCall)}</dd></div>
              <div><dt>Decision score</dt><dd>{result.decision.score}/100</dd></div>
              {result.streetDecisions && result.streetDecisions > 1 && <div><dt>Street decisions</dt><dd>{result.streetDecisions}</dd></div>}
              <div><dt>Estimated equity</dt><dd>{Math.round(result.decision.estimatedEquity * 100)}%</dd></div>
            </dl>
          </section>
          <section>
            <span className="eyebrow">Outcome</span>
            <div className="revealed-hand">
              <PlayingCard card={result.opponentCards[0]} small />
              <PlayingCard card={result.opponentCards[1]} small />
              <div><strong>{result.opponentHand.description}</strong><span>{result.opponentAction}</span></div>
            </div>
            <p className="outcome-line">
              {result.winner === "player" ? `You won with ${result.playerHand.description}.` : result.winner === "tie" ? "The pot was split." : `Opponent wins with ${result.opponentHand.description}.`}
            </p>
          </section>
        </div>
        <section className="analysis-box">
          <span className="eyebrow">Why</span>
          <p>{result.decision.explanation}</p>
          {scenario.toCall > 0 && (
            <p className="math-line">
              Call {scenario.toCall.toLocaleString()} into a final pot of {(scenario.pot + scenario.toCall + (scenario.potIncludesOutstandingBet ? 0 : scenario.toCall)).toLocaleString()} ·
              Required equity {Math.round(result.decision.requiredEquity * 100)}%
            </p>
          )}
          <div className="concepts">{result.decision.concepts.map((concept) => <span key={concept}>{concept}</span>)}</div>
          {showDetails && (
            <div className="score-breakdown">
              {Object.entries(result.decision.actionScores)
                .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
                .map(([action, score]) => <span key={action}><b>{actionLabel(action, scenario.toCall)}</b><i><em style={{ width: `${score}%` }} /></i><strong>{score}</strong></span>)}
              <p><b>Likely range:</b> {scenario.opponentRange}</p>
              <p className="mono">Reproducible seed: {result.seed}</p>
            </div>
          )}
        </section>
        <footer className="result-action-bar">
          <div className="result-secondary-actions">
            <button className="btn secondary" onClick={() => setShowDetails((value) => !value)}>{showDetails ? "Hide details" : "Review details"}</button>
            <a className="btn secondary" href={`/practice?category=${encodeURIComponent(scenario.category)}`}>Practice concept</a>
          </div>
          <button className="btn primary next-hand-btn" data-testid="next-hand" onClick={onNext}>Next hand →</button>
        </footer>
      </article>
    </div>
  );
}
