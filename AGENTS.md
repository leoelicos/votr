# AGENTS.md: Votr

Shared context for every contributor, human or AI. Read this first; don't rediscover the repo or rely on chat history.

## Purpose

Votr settles tech debates. Anyone can create a matchup between two technologies from the catalogue, vote once per browser, and watch the results bar move live. It began in 2022 as _Tech Matchup_ (MERN + Apollo GraphQL, Heroku); the 2026 rebuild keeps the idea and the original 11 techs and replaces the stack. Live site is the repo homepage (Vercel).

## Stack

React Router 8 in framework mode (SSR, loaders/actions, works without JavaScript), React 19, TypeScript (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), Drizzle ORM on Postgres (Neon in production, PGlite in-process for dev/tests/previews), Zod for input, plain CSS with tokens in `app/styles/tokens.css`. Tests: Vitest (node, real PGlite) and Playwright + `@axe-core/playwright` (Chromium, WCAG 2.2 AA). Lint oxlint, format oxfmt. Node 24.

## Repo map

```
app/
  root.tsx                 document shell, security headers, theme, error boundary
  routes.ts                route table
  routes/
    home.tsx               hero, stats, search + sort, matchup grid
    new.tsx                create form (grouped selects, swap, surprise me, error summary)
    matchup.tsx            vote arena, optimistic vote, live results (polls every 4s while visible)
    theme.ts               POST light | dark | system -> cookie
    api.*.ts               JSON API: health, techs, matchups (GET/POST), matchups/:id, matchups/:id/vote
  lib/
    schema.ts              techs, matchups (pair_key unique), votes (unique matchup+voter)
    db.server.ts           DATABASE_URL -> Postgres, else PGlite; bootstrap under an advisory lock
    migrate.ts             tiny migrator for drizzle/*.sql (used by server and CLI)
    queries.server.ts      every DB read/write (castVote is the anti-double-vote logic)
    cookies.server.ts      theme cookie + anonymous voter id cookie
    tally.ts, validation.ts, text.ts   pure helpers (unit tested)
    seed-data.ts           tech catalogue + starter matchups
  components/              header, footer, theme switch, matchup card, split bar, tech badge, icons
  styles/                  tokens.css (colours; contrast-tested) + app.css
drizzle/                   generated SQL migrations (commit them)
scripts/                   db:migrate / db:seed CLIs
tests/unit/                Vitest
tests/e2e/                 Playwright: flows, a11y (axe light+dark, keyboard), responsive
```

## Commands

- `npm run dev` serves http://localhost:4463 (strict port)
- `npm run check` = typecheck + lint + format check + unit tests
- `npm run test:e2e` builds and serves on port 4462 (override `E2E_PORT`), demo DB only
- `npm run db:generate` after editing `schema.ts`, then commit the new `drizzle/*.sql`

## Rules

- **No manual testing.** Behaviour changes need a unit or e2e test; `npm run check` and `npm run test:e2e` must be green before merge.
- **One vote per browser per matchup** is enforced by the `votes_matchup_voter_idx` unique index plus the `votr_voter` cookie. Keep `castVote` transactional; never increment counters outside it.
- **Migrations run themselves.** Every cold start calls `bootstrapDatabase` (advisory lock, idempotent). Never edit an applied migration; add a new one.
- **Accessibility is a gate.** axe must pass in light and dark; keyboard paths tested; targets ≥ 24px; no sideways scroll from 320px; colour is never the only cue (numbers are always printed next to bars). New colour tokens must be added to `tests/unit/contrast.test.ts`.
- **Progressive enhancement.** Forms are real `<form>`s; voting and creating work with JavaScript off.
- **Secrets.** Only `DATABASE_URL`, set in Vercel (Production, sensitive). Never commit `.env` or print the value. Previews and CI run on the in-memory demo DB.
- **Unique ports.** Dev 4463, preview 4464, e2e 4462. Never kill other processes.
