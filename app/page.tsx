import Link from "next/link";
import { HomeStats } from "@/components/stats/HomeStats";

export default function Home() {
  return (
    <main className="home-page">
      <section className="hero poker-room-hero">
        <div className="hero-noise" />
        <div className="room-lamp" aria-hidden="true"><i /></div>
        <div className="hero-copy">
          <div className="club-plaque">
            <span>EST. MMXXVI</span>
            <h1><b>FOLD</b><em>OR</em><b>SHOVE</b></h1>
            <small>THE DECISION ROOM</small>
          </div>
          <div className="live-label"><i /> TABLES OPEN · POKER EDUCATION</div>
          <h2>Every street. Every decision.<br /><em>Protect your stack.</em></h2>
          <p>Pull up a chair for a fresh shuffled deal. Read the range, price each call, and play the hand from preflop through the river.</p>
          <div className="hero-actions">
            <Link className="btn primary large" href="/campaign">Start the climb <span>→</span></Link>
            <Link className="btn ghost large" href="/practice">Practice mode</Link>
          </div>
          <small>Members play with virtual chips. No account or real money.</small>
        </div>
        <div className="hero-card">
          <div className="table-number">TABLE No. 04</div>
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
          <div><span className="eyebrow">Daily challenge</span><h2>Ten seeded hands. Same for everyone.</h2><p>One official mastery score each local calendar day.</p></div>
          <b>Play today’s challenge →</b>
        </Link>
        <HomeStats />
      </section>

      <section className="how-section">
        <div className="section-heading"><span className="eyebrow">The training loop</span><h2>Play the line. Learn the why.</h2><p>Every deal is randomly generated, while each street decision is scored for the poker concept it tests.</p></div>
        <div className="step-grid">
          {[
            ["01", "Take a fresh deal", "A full deck generates new hole cards, positions, stacks, opponent, and board."],
            ["02", "Play every street", "Fold, check, call, bet, raise, or shove as action moves from preflop to river."],
            ["03", "Review the full line", "See the showdown and a score that reflects every decision you made during the hand."],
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
