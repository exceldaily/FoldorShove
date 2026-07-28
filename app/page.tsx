import Image from "next/image";
import Link from "next/link";
import { HomeStats } from "@/components/stats/HomeStats";
import { botProfiles } from "@/data/botProfiles";

const board = ["A\u2665", "K\u2660", "7\u2663", "4\u2666", "2\u2660"];
const opponentLabels = ["The Nit", "The Wildcard", "The Sticky One", "The Pro", "The Ambush"];

export default function Home() {
  return (
    <main className="home-page championship-home">
      <div className="championship-ribbon" aria-label="Championship event information">
        <span>Fold or Shove Championship Series</span>
        <b>Main Event Training Floor</b>
        <em>Virtual chips only</em>
      </div>

      <section className="hero championship-hero">
        <div className="arena-grid" aria-hidden="true" />
        <div className="arena-spotlight spotlight-left" aria-hidden="true" />
        <div className="arena-spotlight spotlight-right" aria-hidden="true" />

        <div className="hero-copy championship-copy">
          <div className="series-lockup">
            <Image className="hero-brand-logo" alt="Fold or Shove emblem" height={112} priority src="/brand/fold-or-shove-mark.webp" unoptimized width={112} />
            <div>
              <span>Official decision training game</span>
              <strong>Fold or Shove</strong>
              <small>Championship Series</small>
            </div>
          </div>

          <div className="broadcast-status"><i /> Feature table training <em>Live</em></div>
          <h1>Make the read.<br /><span>Own the moment.</span></h1>
          <p>Take your seat under the lights. Play freshly shuffled Hold&apos;em hands street by street, protect your tournament stack, and learn from every decision.</p>

          <div className="hero-actions">
            <Link className="btn primary large" href="/campaign">Enter the main event <span>&rarr;</span></Link>
            <Link className="btn ghost large" href="/practice">Open practice table</Link>
          </div>

          <div className="event-meta" aria-label="Game features">
            <div><strong>05</strong><span>Championship<br />tables</span></div>
            <div><strong>20</strong><span>Hands per<br />table</span></div>
            <div><strong>100%</strong><span>Strategy-first<br />scoring</span></div>
          </div>
        </div>

        <div className="championship-stage">
          <div className="stage-crown">
            <span>Feature Table</span>
            <strong>Table 04</strong>
            <em>Decision Lab</em>
          </div>
          <div className="stage-lights" aria-hidden="true"><i /><i /><i /><i /><i /></div>

          <div className="hero-card championship-table-card">
            <div className="scenario-preview">
              <header>
                <span>River &middot; Hand 08</span>
                <b>Championship level</b>
              </header>
              <div className="mini-table">
                <div className="mini-opponent">
                  <Image alt="The Maniac" height={42} src="/opponents/maniac.webp" unoptimized width={42} />
                  <span>THE MANIAC<small>$5,900</small></span>
                </div>
                <div className="preview-board" aria-label="Example community cards">
                  {board.map((card) => <b key={card}>{card}</b>)}
                </div>
                <strong className="preview-pot">POT <span>$3,200</span></strong>
                <div className="preview-hand"><b>A&#9827;</b><b>J&#9830;</b></div>
              </div>
              <div className="preview-decision">
                <span>TO CALL <b>$2,400</b></span>
                <div><button>FOLD</button><button>CALL</button></div>
              </div>
            </div>
            <div className="score-preview broadcast-lower-third">
              <span className="rating-pill strong">Strong</span>
              <div><strong>91</strong><small>DECISION<br />SCORE</small></div>
              <p>Correct call. The bet is polarized, and this opponent arrives with enough missed draws.</p>
            </div>
          </div>

          <div className="coverage-bar">
            <span>F/S LIVE</span>
            <b>MAIN EVENT &middot; FEATURE TABLE</b>
            <em>Decision 08 of 20</em>
          </div>
        </div>
      </section>

      <section className="home-feature-rail" aria-label="Training features">
        <div><i>01</i><span><strong>Fresh deals</strong><small>Randomly generated hands</small></span></div>
        <div><i>02</i><span><strong>Every street</strong><small>Action from preflop to river</small></span></div>
        <div><i>03</i><span><strong>Five opponents</strong><small>Distinct player personalities</small></span></div>
        <div><i>04</i><span><strong>Full review</strong><small>Every decision explained</small></span></div>
      </section>

      <section className="mode-strip">
        <Link href="/daily" className="daily-card">
          <span className="calendar-icon">26<small>JUL</small></span>
          <div><span className="eyebrow">Daily championship</span><h2>Ten seeded hands. Same field for everyone.</h2><p>Post one official mastery score each local calendar day.</p></div>
          <b>Play today&apos;s challenge &rarr;</b>
        </Link>
        <HomeStats />
      </section>

      <section className="home-opponents">
        <div className="opponents-heading">
          <div>
            <span className="eyebrow">Know the field</span>
            <h2>Five opponents.<br />Five different problems.</h2>
          </div>
          <div>
            <p>Learn to adjust when the player across the felt changes. Each opponent has their own ranges, pressure points, and betting personality.</p>
            <Link href="/campaign">Take your seat <span>&rarr;</span></Link>
          </div>
        </div>
        <div className="home-opponent-grid">
          {botProfiles.map((bot, index) => (
            <article className={`home-opponent-card opponent-${bot.id}`} key={bot.id}>
              <div className="opponent-photo-wrap">
                <Image alt={`${bot.name} poker opponent`} height={320} src={bot.portrait} unoptimized width={320} />
                <span>{String(index + 1).padStart(2, "0")}</span>
              </div>
              <div>
                <small>{opponentLabels[index]}</small>
                <h3>{bot.name}</h3>
                <p>{bot.description}</p>
                <footer><span>Aggression <b>{bot.aggression}</b></span><span>Tightness <b>{bot.tightness}</b></span></footer>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="how-section">
        <div className="section-heading"><span className="eyebrow">Your road to the final table</span><h2>Play the line. Learn the why.</h2><p>Every deal is randomly generated, while each street decision is scored for the poker concept it tests.</p></div>
        <div className="step-grid">
          {[
            ["01", "Take your seat", "A full deck generates new hole cards, positions, stacks, opponent, and board."],
            ["02", "Play under pressure", "Fold, check, call, bet, raise, or shove as action moves from preflop to river."],
            ["03", "Review the broadcast", "See the showdown and a score that reflects every decision you made during the hand."],
          ].map(([number, title, text]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </section>

      <section className="principle-banner">
        <div><span>THE CHAMPIONSHIP MINDSET</span><h2>Good decisions can lose.<br />Bad decisions can win.</h2></div>
        <p>Fold or Shove scores the quality of your thinking separately from the cards that fall. Variance is real. Your process is what improves.</p>
      </section>

      <footer className="site-footer">
        <span className="footer-brand"><Image alt="" height={38} src="/brand/fold-or-shove-mark.webp" unoptimized width={38} />FOLD / SHOVE</span>
        <p>Virtual chips only. Built for poker education&mdash;no deposits, prizes, or real-money play.</p>
        <Link href="/how-to-play">How it works &rarr;</Link>
      </footer>
    </main>
  );
}
