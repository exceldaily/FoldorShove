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
          <h2>One hand. One decision.<br /><em>Protect your stack.</em></h2>
          <p>Pull up a chair. Read the range, price the call, and make the move in a card room built for better decisions—not lucky outcomes.</p>
          <div className="hero-actions">
            <Link className="btn primary large" href="/play">Take a seat <span>→</span></Link>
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
            ["03", "Watch it run out", "See the turn, river, and showdown before reviewing the quality of your decision."],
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
