# Fold or Shove

Fold or Shove is a fast, educational Texas Hold’em decision trainer. Each hand presents a mid-action poker spot, scores the player’s choice independently from the card outcome, and explains the strategy in plain language.

This project uses virtual chips only. It has no deposits, withdrawals, prizes, gambling links, or real-money functionality.

## Run locally

Requirements: Node.js 22.13 or later.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Useful checks:

```bash
npm test
npm run typecheck
npm run build
```

## Product surfaces

- `/` — product introduction, Daily Hand entry, and local stats preview
- `/play` — survival run with a $10,000 starting bankroll
- `/practice` — filtered, no-bankroll-impact training
- `/daily` — one deterministic calendar-day scenario
- `/results` — the most recent run summary
- `/stats` — persistent performance, leak, history, level, and achievement data
- `/how-to-play` — beginner-friendly poker concepts

## Architecture

Poker rules are independent from React:

```text
app/                 Routes and metadata
components/          Game, poker, results, stats, and layout UI
data/                50 scenarios, five bot profiles, achievements
engine/              Deck, RNG, evaluator, scenario, decision, and betting logic
lib/                 Local progression and statistics persistence
tests/               Poker engine and scenario validation tests
types/               Strict shared TypeScript models
```

The app uses Next.js-compatible App Router components through the Vinext deployment runtime, TypeScript, Tailwind CSS, and native CSS. No paid API or authentication is required.

## Game logic

### Scenarios

Ten curated educational situations are adjusted across all five bot personalities, creating 50 validated scenario templates. Each template contains visible cards, stacks, action history, legal actions, opponent range, weighted hidden hands, strategic action scores, concepts, and an explanation.

All card selection and board completion use seeded randomness. The seed is shown in the game interface and stored in hand history. Daily Hand uses the local date in `YYYY-MM-DD` format.

### Decision scoring

Each legal action has a transparent 0–100 practical-strategy score:

- 90–100: Optimal
- 75–89: Strong
- 55–74: Acceptable
- 30–54: Questionable
- 0–29: Poor

The recommendation is the highest-scoring legal action. The system is a practical educational rules engine, not a GTO solver. Bot personality adjustments change the value of calls, bluffs, and value raises.

### Outcome

Opponent cards are sampled from a weighted range consistent with the visible cards and action. The remaining board is dealt from a duplicate-safe seeded deck. The internal evaluator checks every five-card combination from seven cards and correctly ranks high card through straight flush, compares kickers, and handles split pots.

The strategic rating is calculated before the showdown outcome. A correct decision can lose and a poor decision can win.

### Persistence

MVP progression is stored on the player’s device:

- run bankroll and streak
- accuracy by street, opponent, and category
- hand history and reproducible seed
- level and XP
- achievements
- Daily Hand completion
- accessibility and gameplay settings

Reset Progress removes only Fold or Shove keys from local browser storage. No personal or sensitive data is collected.

## Orbitstack / Supabase

The MVP intentionally does not require an external database. `.env.example` reserves the future Orbitstack Supabase connection contract without shipping credentials or coupling the poker engine to a vendor.

Recommended cloud-sync phase:

1. Add anonymous or email authentication.
2. Create versioned migrations for profiles, aggregate stats, daily-hand submissions, and cross-device history.
3. Add a repository layer behind the existing local storage service.
4. Keep scenario generation and decision evaluation local and deterministic.
5. Use row-level security so each player can access only their own progression.

To connect a real Orbitstack project, provide its Supabase project reference and public URL. Secrets must be configured in the deployment environment and never committed.

## Accessibility

- semantic controls and readable labels
- visible keyboard focus
- shortcuts: `F` fold, `K` check, `C` call, `R` raise, `A` all in
- large touch targets and mobile action grid
- suit names available to assistive technology
- reduced-motion preference and explicit setting
- four-color deck option
- no important hover-only information

## Known MVP boundaries

- Most hands focus on one major decision, with a compact opponent response and seeded showdown.
- Equity estimates are curated per scenario rather than a full live range Monte Carlo solver.
- Community-choice percentages are a future aggregation feature; no fake leaderboard is presented.
- Cloud sync and authentication are reserved but disabled.

## Best next improvements

1. Add a fast Web Worker Monte Carlo equity service against range combinations.
2. Connect Orbitstack Supabase for cross-device stats and real Daily Hand aggregates.
3. Expand the curator tooling so poker coaches can author and validate hundreds of multi-street situations.
