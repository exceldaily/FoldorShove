import Image from "next/image";
import Link from "next/link";
import { HomeStats } from "@/components/stats/HomeStats";
import { botProfiles } from "@/data/botProfiles";

const board = ["A\u2665", "K\u2660", "7\u2663", "4\u2666", "2\u2660"];
const opponentLabels = ["The Nit", "The Wildcard", "The Sticky One", "The Pro", "The Ambush"];

export default function Home() {
  return (
    <main className="home-page championship-home smokehouse-home retro90-home">
      <div className="championship-ribbon" aria-label="House game information">
        <span>Fold or Shove Social Club</span>
        <b>The backroom decision game</b>
        <em>Virtual chips &middot; House rules</em>
      </div>

      <section className="hero championship-hero">
        <div className="arena-grid" aria-hidden="true" />
        <div className="arena-spotlight spotlight-left" aria-hidden="true" />
        <div className="arena-spotlight spotlight-right" aria-hidden="true" />
        <div className="room-smoke smoke-one" aria-hidden="true" />
        <div className="room-smoke smoke-two" aria-hidden="true" />

        <div className="hero-copy championship-copy">
          <div className="series-lockup">
            <Image className="hero-brand-logo" alt="Fold or Shove emblem" height={112} priority src="/brand/fold-or-shove-mark.webp" unoptimized width={112} />
            <div>
              <span>Old-school table &middot; New-school feedback</span>
              <strong>Fold or Shove</strong>
              <small>The Retro Poker Club</small>
            </div>
          </div>

          <div className="broadcast-status"><i /> The late show is on <em>Open</em></div>
          <h1>Pull up a chair.<br /><span>Trust your read.</span></h1>
          <p>The felt is worn, the light hangs low, and every regular has a tell. Play freshly shuffled Hold&apos;em hands from the first deal to the river&mdash;then settle up with the truth.</p>

          <div className="hero-actions">
            <Link className="btn primary large" href="/campaign">Take a seat <span>&rarr;</span></Link>
            <Link className="btn ghost large" href="/practice">Play a practice hand</Link>
          </div>

          <div className="event-meta" aria-label="Game features">
            <div><strong>05</strong><span>Backroom<br />regulars</span></div>
            <div><strong>20</strong><span>Hands on<br />the slate</span></div>
            <div><strong>1</strong><span>Honest review<br />after every hand</span></div>
          </div>
        </div>

        <div className="championship-stage">
          <div className="stage-crown">
            <span>Back Room</span>
            <strong>Table 04</strong>
            <em>No spectators</em>
          </div>
          <div className="stage-lights" aria-hidden="true"><i /><i /><i /><i /><i /></div>

          <div className="hero-card championship-table-card">
            <div className="scenario-preview">
              <header>
                <span>River &middot; Hand 08</span>
                <b>Late-night game</b>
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
            <span>House Game</span>
            <b>BACK ROOM &middot; TABLE 04</b>
            <em>Hand 08 of 20</em>
          </div>
        </div>
      </section>

      <section className="home-feature-rail" aria-label="Training features">
        <div><i>01</i><span><strong>A fresh deck</strong><small>No two deals alike</small></span></div>
        <div><i>02</i><span><strong>Every street</strong><small>Preflop through the river</small></span></div>
        <div><i>03</i><span><strong>Five regulars</strong><small>Every one plays different</small></span></div>
        <div><i>04</i><span><strong>Settle the hand</strong><small>Every decision explained</small></span></div>
      </section>

      <section className="mode-strip">
        <Link href="/daily" className="daily-card">
          <span className="calendar-icon">26<small>JUL</small></span>
          <div><span className="eyebrow">Tonight&apos;s chalkboard</span><h2>Ten hands. One line in the house ledger.</h2><p>The same deal for every player who walks through the door.</p></div>
          <b>Play tonight&apos;s game &rarr;</b>
        </Link>
        <HomeStats />
      </section>

      <section className="home-opponents">
        <div className="opponents-heading">
          <div>
            <span className="eyebrow">Know the field</span>
            <h2>Meet the regulars.<br />Every stool has a story.</h2>
          </div>
          <div>
            <p>One folds until midnight. One never met a bet he would not call. Learn the habits, spot the tells, and adjust when the face across the felt changes.</p>
            <Link href="/campaign">Join the house game <span>&rarr;</span></Link>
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
        <div className="section-heading"><span className="eyebrow">How the house game works</span><h2>Play the line. Hear the truth.</h2><p>Every deal is shuffled fresh. Every street is yours to play. When the hand is over, the house tells you where the money should have gone.</p></div>
        <div className="step-grid">
          {[
            ["01", "Cut the deck", "A full deck deals new hole cards, position, stacks, opponent, and board."],
            ["02", "Play it straight", "Fold, check, call, bet, raise, or shove as the hand moves from preflop to river."],
            ["03", "Settle with the house", "See the showdown and get the plain-spoken truth about every decision you made."],
          ].map(([number, title, text]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </section>

      <section className="principle-banner">
        <div><span>THE ONLY HOUSE RULE THAT MATTERS</span><h2>Good decisions can lose.<br />Bad decisions can win.</h2></div>
        <p>Fold or Shove scores the quality of your thinking separately from the cards that fall. Variance is real. Your process is what improves.</p>
      </section>

      <footer className="site-footer">
        <span className="footer-brand"><Image alt="" height={38} src="/brand/fold-or-shove-mark.webp" unoptimized width={38} />FOLD / SHOVE</span>
        <p>Virtual chips only. No deposits, no prizes, no marker waiting at the cage.</p>
        <Link href="/how-to-play">Read the house rules &rarr;</Link>
      </footer>
    </main>
  );
}
