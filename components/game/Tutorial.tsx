"use client";

import { useState } from "react";

const steps = [
  ["01", "Read your hand", "Start with your two cards. Pairs, connected cards, and high cards carry very different potential."],
  ["02", "Read the board", "Look for made hands, draws, and cards that change which player has the range advantage."],
  ["03", "Price the call", "Compare the amount to call with the pot. You need enough equity to justify the price."],
  ["04", "Profile the opponent", "A bet from The Rock means something different from the same bet by The Maniac."],
  ["05", "Play every street", "Fold, check, call, bet, raise, or shove as action returns to you from preflop through the river."],
  ["06", "Separate skill from luck", "A strong line can lose. A poor line can win. Your hand score grades the decisions, not the result."],
];

export function Tutorial({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const item = steps[step]!;
  return (
    <div className="tutorial-backdrop" role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
      <article className="tutorial-card">
        <header><span>FIRST RUN · {step + 1} OF {steps.length}</span><button onClick={onComplete}>Skip tutorial</button></header>
        <div className="tutorial-number">{item[0]}</div>
        <h2 id="tutorial-title">{item[1]}</h2>
        <p>{item[2]}</p>
        <div className="tutorial-progress">{steps.map((_, index) => <i className={index <= step ? "active" : ""} key={index} />)}</div>
        <footer>
          <button className="btn secondary" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>Back</button>
          <button className="btn primary" onClick={() => step === steps.length - 1 ? onComplete() : setStep((value) => value + 1)}>
            {step === steps.length - 1 ? "Deal the first hand" : "Continue"} →
          </button>
        </footer>
      </article>
    </div>
  );
}
