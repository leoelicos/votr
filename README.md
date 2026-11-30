# Votr

**Settle tech debates, one vote at a time.** Pit two technologies against each other, pick a side, and watch the results move live.

**Live:** https://votr-sage.vercel.app

![Votr matchup page at 1280px](docs/screenshots/matchup-1280.png)

## Why it exists

Every "React or Vue?", "tabs or spaces?" thread ends the same way: hundreds of replies, no answer. Votr turns the argument into a number in two clicks, with no sign-up:

- **Start a matchup** between any two techs in the catalogue (36 of them, including the original 2022 eleven). Reversed duplicates ("Vue vs React") go to the existing matchup, so votes never split.
- **Vote once.** Each browser gets one vote per matchup, enforced by an anonymous cookie and a unique database index, so double-clicks and replays don't count twice.
- **Watch it move.** Results refresh every few seconds while the tab is visible, with a tug-of-war bar, percentages, and a plain-English verdict ("TypeScript has a clear lead").
- **Browse** by most votes, newest, or closest race, and search by tech.
- **Peek** at results without voting, or share a matchup with the native share sheet (clipboard fallback).

## Accessible and responsive by default

- WCAG 2.2 AA: axe-core runs in light and dark mode on every page in CI; every colour pair is unit-tested for contrast.
- Works from 320px wide with no sideways scrolling; touch targets ≥ 24px (most are 44px).
- Full keyboard support, skip link, focus moved to the heading on navigation, live-region announcements when your vote counts.
- Progressive enhancement: create and vote work with JavaScript turned off.
- Light, dark, or system theme, remembered in a cookie so there's no flash.
- Respects `prefers-reduced-motion` and Windows High Contrast.

| 320px                                           | 1280px                                            |
| ----------------------------------------------- | ------------------------------------------------- |
| ![Home at 320px](docs/screenshots/home-320.png) | ![Home at 1280px](docs/screenshots/home-1280.png) |

## Stack

| Layer    | Choice                                                                      |
| -------- | --------------------------------------------------------------------------- |
| App      | React Router 8 (framework mode, SSR) + React 19 + strict TypeScript         |
| Data     | Postgres via Drizzle ORM; Neon in production, PGlite (WASM) everywhere else |
| Validate | Zod                                                                         |
| Style    | Plain CSS with design tokens, Space Grotesk                                 |
| Tests    | Vitest (unit, against real PGlite) + Playwright + axe-core                  |
| Quality  | oxlint, oxfmt, GitHub Actions                                               |
| Hosting  | Vercel (functions in `syd1`) + Neon free tier (AWS Sydney)                  |

The 2022 original was Create React App + Apollo Client, an Express + Apollo Server API, and MongoDB via Mongoose, hosted on Heroku (now gone).

## Run it

```sh
npm install
npm run dev          # http://localhost:4463
```

No database needed: without `DATABASE_URL` the server boots an in-memory Postgres (PGlite), runs the migrations, and seeds the catalogue and starter matchups. Set `PGLITE_DIR=.data/pglite` in `.env` to keep data between restarts, or `DATABASE_URL` to use a real Postgres (see `.env.example`).

```sh
npm run check        # typecheck + lint + format + unit tests
npm run test:e2e     # build, serve on :4462 with the demo DB, run Playwright + axe
npm run db:generate  # after editing app/lib/schema.ts
npm run db:migrate   # apply migrations to DATABASE_URL (also happens automatically on boot)
```

## API

All JSON, no auth.

| Method | Path                     | Body / query                    | Notes                                    |
| ------ | ------------------------ | ------------------------------- | ---------------------------------------- |
| GET    | `/api/health`            |                                 | `{ ok, database: "postgres" \| "demo" }` |
| GET    | `/api/techs`             |                                 | catalogue                                |
| GET    | `/api/matchups`          | `?q=react&sort=hot\|new\|close` | list with tallies                        |
| POST   | `/api/matchups`          | `{ "tech1": 1, "tech2": 2 }`    | 201 created, 200 existing pair, 422      |
| GET    | `/api/matchups/:id`      |                                 | one matchup with tally                   |
| POST   | `/api/matchups/:id/vote` | `{ "choice": 1 \| 2 }`          | 200 counted, 409 already voted           |

## Deploy

The `votr` Vercel project (team `leoelicos-projects`) is connected to this repo: `main` deploys to production at [votr-sage.vercel.app](https://votr-sage.vercel.app), every PR gets a preview. Vercel detects React Router automatically; `vercel.json` pins functions to Sydney (`syd1`), next to the free Neon project `votr` (AWS `ap-southeast-2`).

| Environment | `DATABASE_URL`                      |
| ----------- | ----------------------------------- |
| Production  | Neon `votr`, pooled, sensitive      |
| Preview     | unset: demo mode (in-memory PGlite) |

On its first request each server instance runs `bootstrapDatabase`: inside one transaction holding a Postgres advisory lock it applies pending migrations and seeds an empty database. A fresh database or a new migration needs no manual step. Previews deliberately run in demo mode so test votes never touch production data; each serverless instance has its own in-memory database there, which resets when it goes cold.

## Project layout

See [AGENTS.md](AGENTS.md) for the repo map and contribution rules.
