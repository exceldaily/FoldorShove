# Fold or Shove

Fold or Shove is an educational Texas Hold’em decision trainer built around **The Bankroll Climb**. Players progress through five campaign tables by meeting both bankroll and strategic-accuracy targets with virtual chips.

Decision quality is always scored independently from the card outcome. A correct decision can lose; a poor decision can win.

## Run locally

Requires Node.js 22.13 or later.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

## Product surfaces

- `/campaign` — five-table Bankroll Climb progression and active-run resume
- `/play` — randomized, multi-street campaign gameplay
- `/practice` — filtered training without bankroll pressure
- `/daily` — deterministic ten-hand daily challenge
- `/weekly` — deterministic thirty-hand weekly challenge
- `/leaderboards` — Daily, Weekly, Campaign, and opponent mastery rankings
- `/results` — campaign grade and transparent Mastery Score breakdown
- `/challenge-results` — official or practice challenge result
- `/stats` — lifetime decisions, campaign, challenges, and opponent mastery
- `/how-to-play` — beginner-friendly poker concepts

## Architecture

Poker rules and progression rules are independent from React:

```text
app/                 Routes and metadata
components/          Campaign, game, challenge, results, stats, and layout UI
data/                Campaign tables, missions, bot profiles, and scenarios
engine/              Poker engine plus scoring, campaign, challenge, and mastery rules
lib/                 Versioned persistence and leaderboard repositories
tests/               Poker and progression unit/integration coverage
types/               Strict poker and progression TypeScript models
```

The app uses the App Router through the Vinext runtime, TypeScript, Tailwind CSS, and native CSS.

## Central decision scoring

Every legal action receives a transparent 0–100 strategy score:

- 90–100: Optimal
- 75–89: Strong
- 55–74: Acceptable
- 30–54: Questionable
- 0–29: Poor

Headline accuracy is calculated only by `engine/scoring.ts`. Optimal and Strong decisions count as correct. Acceptable decisions count only when the engine explicitly marks the action strategically valid. Questionable and Poor decisions are incorrect.

## Persistence

`lib/progressionStore.ts` stores a versioned `PersistedGameData` document on the player’s device. It includes:

- campaign unlocks and best table results
- resumable active campaign run and decision history
- completed campaign runs and Mastery Score breakdowns
- official and practice Daily/Weekly results
- local leaderboard entries
- opponent mastery ranks and badges

Older or incomplete saved data is migrated onto safe defaults.

## Leaderboard backend

Supabase is not currently installed, so the app does not ship a partial cloud dependency. `lib/leaderboardRepository.ts` provides:

- `LeaderboardRepository`
- `LocalLeaderboardRepository` for development
- `SupabaseLeaderboardRepository` placeholder with documented failure behavior

Demo leaderboard entries are visibly labeled. They are never presented as live player data.

When Orbitstack Supabase credentials and identity rules are ready, implement the placeholder through validated server writes, unique official challenge constraints, and Row Level Security. Never commit service-role credentials.

## Accessibility

- semantic controls and readable labels
- visible keyboard focus and large touch targets
- shortcuts: `F` fold, `K` check, `C` call, `R` raise, `A` all in
- reduced-motion support and restrained progress animation
- compact mobile navigation and mobile run objective
- four-color deck option

## Current limitations

- Leaderboards are local until Orbitstack Supabase is activated.
- The decision engine is a practical educational model, not a GTO solver.
- Challenge sequences are deterministic on-device; server-side seed validation belongs in the cloud repository implementation.
