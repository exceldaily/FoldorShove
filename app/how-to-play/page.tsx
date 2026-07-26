import Link from "next/link";

const lessons = [
  {
    number: "01", title: "Texas Hold’em in 60 seconds",
    body: "You receive two private cards. Up to five community cards arrive across the flop, turn, and river. Make the strongest five-card hand—or win by making the opponent fold.",
    callout: "You can use both, one, or none of your hole cards in the final five-card hand.",
  },
  {
    number: "02", title: "Your available actions",
    body: "Fold gives up the pot. Check passes when no bet is facing you. Call matches a bet. Raise increases it. All In commits every remaining chip. The right action depends on ranges, price, and stack depth—not just your cards.",
    callout: "Keyboard: F fold · K check · C call · R raise · A all in",
  },
  {
    number: "03", title: "Pot odds",
    body: "Pot odds convert the price of a call into required equity. If the pot is $1,200 and calling costs $400, the final pot is $2,000. Your $400 call needs 20% equity to break even.",
    formula: "$400 ÷ $2,000 = 20% required equity",
  },
  {
    number: "04", title: "Drawing hands",
    body: "A draw is not strong yet, but can improve. A flush draw usually has nine remaining suit cards. An open-ended straight draw usually has eight cards that complete it. Compare the chance to improve with the price offered.",
    callout: "Count clean outs—cards that improve you without frequently improving the opponent more.",
  },
  {
    number: "05", title: "Position",
    body: "Acting later gives you more information. The button can open more hands, control pot size, and apply pressure. Out of position, use tighter ranges and expect harder decisions on later streets.",
    callout: "Information has value. Position lets you collect it before committing chips.",
  },
  {
    number: "06", title: "Fold equity and value",
    body: "A bet can win in two ways: get called by worse hands for value, or make better hands fold as a bluff. Fold equity is the value created when an opponent gives up. Against a calling station, value bet more and bluff less.",
    callout: "Ask: What worse hands call? What better hands fold?",
  },
  {
    number: "07", title: "Bluff catching",
    body: "A bluff catcher beats bluffs but loses to the bettor’s value hands. It earns money only when the opponent bluffs often enough for the pot odds. Personality and the betting story matter more than absolute hand strength.",
    callout: "Large river bets are polarized: very strong hands or bluffs, with fewer medium hands.",
  },
  {
    number: "08", title: "Skill is not the river",
    body: "Poker has variance. A profitable call can lose today. A terrible shove can spike the perfect card. Fold or Shove grades the strategic action before showing the outcome, so luck never rewrites the lesson.",
    callout: "Review the score first. Then review what the cards did.",
  },
];

export default function HowToPlayPage() {
  return (
    <main className="page-shell learn-page">
      <div className="page-intro">
        <span className="eyebrow">The field guide</span>
        <h1>Think in ranges.<br />Act with a reason.</h1>
        <p>You do not need to memorize solver charts to make better decisions. Start with price, position, opponent, and the story the bets tell.</p>
        <Link className="btn primary" href="/practice">Open practice mode →</Link>
      </div>
      <section className="lesson-list">
        {lessons.map((lesson) => (
          <article key={lesson.number}>
            <span>{lesson.number}</span>
            <div><h2>{lesson.title}</h2><p>{lesson.body}</p>
              {lesson.formula && <strong className="formula">{lesson.formula}</strong>}
              {lesson.callout && <blockquote>{lesson.callout}</blockquote>}
            </div>
          </article>
        ))}
      </section>
      <section className="learn-cta"><span className="eyebrow">Ready to apply it?</span><h2>Reading is useful. Decisions build the skill.</h2><Link className="btn primary large" href="/play">Start a run →</Link></section>
    </main>
  );
}
