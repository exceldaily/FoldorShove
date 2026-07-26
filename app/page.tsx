import Link from "next/link";
import { HomeStats } from "@/components/stats/HomeStats";

export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="hero-noise" />
        <div className="hero-copy">
          <div className="live-label"><i /> POKER DECISION TRAINING</div>
          <h1>ONE HAND.<br />ONE DECISION.<br /><em>PROTECT YOUR STACK.</em></h1>
          <p>Read the range. Price the call. Make the move. Fold or Shove turns real poker spots into fast, honest decision training.</p>
          <div className="hero-actions">
            <Link className="btn primary large" href="/play">Start a run <span>→</span></Link>
            <Link className="btn ghost large" href="/practice">Practice mode</Link>
          </div>
          <small>No account. No real money. Just better decisions.</small>
        </div>
        <div className="hero-card">
          <div className="scenario-preview">
            <header><span>RIVER · HAND 08</span><b>ADVANCED</b></header>
            <div className="mini-table">
              <div className="mini-opponent"><i>MN</i><span>THE MANIAC<small>$5,900</small></span></div>
              <div className="preview-board" aria-label="Example community cards">
                {["A♥", "K♠", "7♣", "4♦", "2♠"].map((card) => <b key={card}>{card}</b>)}
              </div>
              <strong className="preview-pot">POT <span>$3,200</span></strong>
              <div className="preview-hand"><b>A♣</b><b>J♦</b></div>
            </div>
            <div className="preview-decision"><span>TO CALL <b>$2,400</b></span><div><button>FOLD</button><button>CALL</button></div></div>
          </div>
          <div className="score-preview">
            <span className="rating-pill strong">Strong</span>
            <div><strong>91</strong><small>DECISION<br />SCORE</small></div>
            <p>Correct call. The bet is polarized, and this opponent arrives with enough missed draws.</p>
          </div>
        </div>
      </section>

      <section className="mode-strip">
        <Link href="/daily" className="daily-card">
          <span className="calendar-icon">26<small>JUL</small></span>
          <div><span className="eyebrow">Daily hand</span><h2>One spot. Same for everyone.</h2><p>A seeded decision refreshes every calendar day.</p></div>
          <b>Play today’s hand →</b>
        </Link>
        <HomeStats />
      </section>

      <section className="how-section">
        <div className="section-heading"><span className="eyebrow">The training loop</span><h2>Make the call. Learn the why.</h2><p>Every hand is built to teach one useful poker concept—not to reward lucky cards.</p></div>
        <div className="step-grid">
          {[
            ["01", "Read the spot", "Your cards, the board, stacks, action history, and opponent profile."],
            ["02", "Choose a line", "Fold, check, call, raise, or shove. Size the bet when it matters."],
            ["03", "Review the decision", "See the recommended action, score, pot odds, range, and actual outcome."],
          ].map(([number, title, text]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </section>

      <section className="principle-banner">
        <div><span>THE RULE THAT MATTERS</span><h2>Good decisions can lose.<br />Bad decisions can win.</h2></div>
        <p>Fold or Shove scores the quality of your thinking separately from the cards that fall. Variance is real. Your process is what improves.</p>
      </section>

      <footer className="site-footer">
        <span>FOLD / SHOVE</span>
        <p>Virtual chips only. Built for poker education—no deposits, prizes, or real-money play.</p>
        <Link href="/how-to-play">How it works →</Link>
      </footer>
    </main>
  );
}
