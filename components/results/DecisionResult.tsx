"use client";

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
  const reviews = result.streetReviews ?? [{
    sequence: 1,
    street: scenario.street,
    board: scenario.communityCards,
    pot: scenario.pot,
    toCall: scenario.toCall,
    playerStack: scenario.playerStack,
    decision: result.decision,
  }];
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
            <span className="eyebrow">Hand summary</span>
            <dl className="result-list">
              <div><dt>Overall score</dt><dd>{result.decision.score}/100</dd></div>
              <div><dt>Decisions reviewed</dt><dd>{reviews.length}</dd></div>
              <div><dt>Final action</dt><dd>{actionLabel(result.decision.selectedAction, scenario.toCall)}</dd></div>
              <div><dt>Final hand</dt><dd>{result.playerHand.description}</dd></div>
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
        <section className="street-review-section">
          <header>
            <div><span className="eyebrow">Your complete line</span><h3>Decision-by-decision review</h3></div>
            <small>{reviews.length} {reviews.length === 1 ? "action" : "actions"} graded</small>
          </header>
          <div className="street-review-list">
            {reviews.map((review) => {
              const actionScores = Object.entries(review.decision.actionScores)
                .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));
              return (
                <article className="street-review-card" key={`${review.street}-${review.sequence}`}>
                  <header>
                    <div className="street-review-title">
                      <i>{String(review.sequence).padStart(2, "0")}</i>
                      <div><span>{review.street} decision</span><strong>{actionLabel(review.decision.selectedAction, review.toCall)}</strong></div>
                    </div>
                    <span className={`street-score ${review.decision.rating.toLowerCase()}`}>
                      <b>{review.decision.score}</b><small>{review.decision.rating}</small>
                    </span>
                  </header>
                  <div className="street-review-context">
                    <div className="review-board" aria-label={`${review.street} board`}>
                      {review.board.length
                        ? review.board.map((card, index) => <PlayingCard card={card} key={`${card.rank}-${card.suit}-${index}`} small />)
                        : <span>No community cards yet</span>}
                    </div>
                    <dl>
                      <div><dt>Pot</dt><dd>${review.pot.toLocaleString()}</dd></div>
                      <div><dt>To call</dt><dd>${review.toCall.toLocaleString()}</dd></div>
                      <div><dt>Your stack</dt><dd>${review.playerStack.toLocaleString()}</dd></div>
                      <div><dt>Equity</dt><dd>{Math.round(review.decision.estimatedEquity * 100)}%</dd></div>
                      {review.toCall > 0 && <div><dt>Needed</dt><dd>{Math.round(review.decision.requiredEquity * 100)}%</dd></div>}
                    </dl>
                  </div>
                  <div className="review-comparison">
                    <div><span>You chose</span><strong>{actionLabel(review.decision.selectedAction, review.toCall)}</strong></div>
                    <i>→</i>
                    <div><span>Best line</span><strong>{actionLabel(review.decision.recommendedAction, review.toCall)}</strong></div>
                  </div>
                  <p>{review.decision.explanation}</p>
                  <div className="review-action-scores" aria-label={`${review.street} action scores`}>
                    {actionScores.map(([action, score]) => (
                      <div
                        className={`${action === review.decision.selectedAction ? "selected" : ""} ${action === review.decision.recommendedAction ? "recommended" : ""}`}
                        key={action}
                      >
                        <span>
                          <b>{actionLabel(action, review.toCall)}</b>
                          {action === review.decision.selectedAction && <small>Your choice</small>}
                          {action === review.decision.recommendedAction && <small>Best</small>}
                        </span>
                        <i><em style={{ width: `${score}%` }} /></i>
                        <strong>{score}</strong>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
        <section className="analysis-box">
          <span className="eyebrow">Overall takeaway</span>
          <p>{result.decision.explanation}</p>
          {scenario.toCall > 0 && (
            <p className="math-line">
              Call {scenario.toCall.toLocaleString()} into a final pot of {(scenario.pot + scenario.toCall + (scenario.potIncludesOutstandingBet ? 0 : scenario.toCall)).toLocaleString()} ·
              Required equity {Math.round(result.decision.requiredEquity * 100)}%
            </p>
          )}
          <div className="concepts">{result.decision.concepts.map((concept) => <span key={concept}>{concept}</span>)}</div>
          <p className="review-range"><b>Opponent read:</b> {scenario.opponentRange}</p>
        </section>
        <footer className="result-action-bar">
          <div className="result-secondary-actions">
            <a className="btn secondary" href={`/practice?category=${encodeURIComponent(scenario.category)}`}>Practice concept</a>
          </div>
          <button className="btn primary next-hand-btn" data-testid="next-hand" onClick={onNext}>Next hand →</button>
        </footer>
      </article>
    </div>
  );
}
