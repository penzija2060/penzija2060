# Пензија 2060

A civic campaign site, Macedonian first and English second, for reforming the Macedonian pension system: a calculator, the ten-step recipe, the path, allies and MPs, and a double opt-in supporter pledge. Every number is dated and linked to its source. Not a party, not a pension company, no money from either.

Expo SDK 58 and Expo Router, web only, server-rendered (`web.output: "server"`), served by Vercel (a Node function in Frankfurt) with Neon Postgres. The Macedonian site is at `/`, the English twin under `/en`. No analytics and no third-party scripts: fonts are self-hosted, and the server calls only Neon and Resend.

Design spec: [docs/superpowers/specs/2026-11-28-penzija-2060-design.md](docs/superpowers/specs/2026-11-28-penzija-2060-design.md) (section 13 overrides the earlier sections). Project rules: [CLAUDE.md](CLAUDE.md). Launch steps: [docs/launch-checklist.md](docs/launch-checklist.md).

## Run it

Needs node 24 (`.mise.toml`) and pnpm 11 (`packageManager` in `package.json`).

```bash
pnpm install
pnpm web                         # dev server (`pnpm start` opens Expo's menu instead)
cp .env.example .env.local       # optional: names only in the example, fill what you need
```

With no `DATABASE_URL` the development server shows sample data (fake counts, endorsements and positions) and prints emails to the console instead of sending them. A production build never does either: it answers 503 until its variables are set.

## Check it

```bash
pnpm check     # pnpm lint, pnpm fmt:check, pnpm typecheck, pnpm test: oxlint, oxfmt, tsc and Jest
```

- Run one test file with `pnpm test --selectProjects app --testPathPattern <name>`. Do not put `--` before the flags: pnpm 11 passes it through and Jest then reads the flags as file patterns.
- Jest has two projects: `app` (jest-expo) and `db` (plain Node, with PGlite standing in for Postgres).
- The theme's colour pairs are guarded by a contrast test: `pnpm test --selectProjects app --testPathPattern contrast`.
- `pnpm lint:fix` and `pnpm fmt` apply what lint and the formatter can. Lefthook runs format, lint and typecheck on commit and the tests on push; commits follow Conventional Commits.

## Build and measure

```bash
pnpm export:web                        # production build into dist/
pnpm cls:serve 8081                    # serve it, with an in-memory stand-in for Neon behind it
pnpm cls http://localhost:8081 --jobs=3   # layout shift, every route, both viewports
pnpm en:audit http://localhost:8081       # the English pages: no Macedonian text, numbers or lang
```

- `pnpm cls:serve [port]` is what `npx expo serve` does plus `scripts/cls-db.ts`, a PGlite database that answers the Neon driver and holds sample data and the 120 members of the Assembly. Plain `npx expo serve` answers 503 for `/` and `/en`, because a production build fails closed without a database.
- `pnpm cls <origin> [routes…]` drives the installed Chrome (puppeteer-core) over a slow network and a slow CPU and prints `CLS <score> <route> <viewport>` for each page, before and after hydration, as a first-time and as a returning visitor. Every score must be 0.00. Use `--jobs=3`: more cells at once has stalled. Options: `--no-throttle`, `--viewport=desktop|mobile`, `--stored=<age>,<salary>`, `--scheme=dark|light`.
- `pnpm en:audit <origin>` exits 1 on any finding. `--hydrated` reads the page after its JavaScript has run, `--allowed` prints what it accepted. On a real deployment it reports the real endorsement text it cannot know: read each hit.
- Client bundle hygiene, after `pnpm export:web` (must print nothing):

  ```bash
  grep -lE "neondatabase|resend|expo-server|PUBLIC_ORIGIN|satori|env\.server|origin\.server" dist/client/_expo/static/js/web/*.js
  ```

- `pnpm share:render` re-renders the 23 share cards in `public/share/` (satori and resvg, never at request time) and writes only the files that changed. Run it, and commit the result, after a step's title, summary or cited names change, after a card's layout changes, and when the domain changes. `pnpm fonts` copies the fonts from Fontsource into `public/fonts` and writes their CSS and the preload list.

## Database and content scripts

The database is Neon Postgres through Drizzle (`src/db/schema.ts`, migrations in `drizzle/`). Everything editorial (the ten steps, assumptions, sources, the agreement, the letter, the changelog) is typed data in the repository, in both languages.

```bash
pnpm db:generate                       # a migration from schema changes (needs no database)
DATABASE_URL=… pnpm db:migrate         # apply the migrations (`pnpm db:studio` browses the data)
DATABASE_URL=… pnpm roadmap:seed       # the milestones and demands; safe to run again
DATABASE_URL=… pnpm mps:import         # data/mps.csv; refuses more than 10 deactivations without --force
DATABASE_URL=… pnpm reviewers add <email> <name…>   # also: reset | disable | list
DATABASE_URL=… pnpm neon:check         # once, on the preview branch: see below
```

- `roadmap:seed`, `mps:import` and `reviewers` read `DATABASE_URL` from the environment or from `.env.local`; a value in the environment wins. `db:migrate` and `db:studio` read `.env.local` through dotenv, which does not override the environment either. Name the target database on the command line when it is not the one in `.env.local`.
- Review accounts are made from the command line, never seeded. `pnpm reviewers add` prints a one-time password once.
- `pnpm neon:check` proves that the neon-http driver behaves like the PGlite the tests use: it makes two pledges and confirms both at once (two different numbers), posts three simultaneous pledges for one address (one row), deletes what it made and prints `ok`. It reads `DATABASE_URL` from the environment only, never from `.env.local`, refuses to run without it and prints what it will create and delete before it does. It takes two numbers from `supporter_number_seq` that a delete does not give back: run it on the preview branch, not on a database that is about to go live. `pnpm neon:check:local` runs the same script against the in-memory stand-in of `cls:serve`, with no Neon involved.

## Environments

Variables (`.env.example` lists the names). Development needs none.

| Variable                                       | What it is                                                                                                                                                        |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                 | Neon connection string. Missing in production: every loader and API route answers 503                                                                             |
| `RESEND_API_KEY`                               | Resend key. Missing in production: `/api/pledge` answers 503 and the join form is replaced by an "unavailable" notice                                             |
| `EMAIL_FROM`                                   | Sender of the confirmation email. A `resend.dev` sender shows the preview notice on the join form                                                                 |
| `EMAIL_HMAC_KEY`                               | Makes one address one row. 32 random bytes as hex, generated once, never changed                                                                                  |
| `RATE_LIMIT_SALT`                              | Keys the rate limiter; may rotate                                                                                                                                 |
| `PUBLIC_ORIGIN`                                | The site's origin, such as `https://penzija2060.com`. It decides every absolute URL: canonical and language links, share images, sitemap, robots.txt, email links |
| `VIBER_URL`, `CONTACT_EMAIL`, `REPOSITORY_URL` | Shown on the join form, the About and Privacy pages and the licence card                                                                                          |
| `SAMPLE_DATA`                                  | `1` forces sample data in development; ignored in production                                                                                                      |

The build always runs as `NODE_ENV=production`, so there are two Vercel environments with the same names and different values: `preview` (a Neon preview branch; `PUBLIC_ORIGIN` unset, so a preview deployment uses its own address) and `production` (`https://penzija2060.com`). Secrets live only in `.env*.local` and in Vercel; nothing but the example is committed.

## Deploy

Deploying to production is outward-facing and is done only with the maintainer's go-ahead. Both commands build here (`vercel build`, which runs `pnpm vercel-build` = `EXPO_NO_DOTENV=1 pnpm export:web`, so local `.env` files never reach a build) and upload the prebuilt output; Vercel does not build the project itself. The entry is `api/index.ts`, the routing and asset caching are in `vercel.json`. The steps, values and checks are in [docs/launch-checklist.md](docs/launch-checklist.md).

```bash
pnpm deploy:web        # a preview deployment with the `preview` environment's variables
pnpm deploy:web:prod   # production: https://penzija2060.com
```

## Continuous integration

`.github/workflows/check.yml` runs `pnpm install --frozen-lockfile` and `pnpm check` on pull requests and by hand, not on pushes (Actions minutes are scarce; Lefthook checks pushes locally). It does not build the site or measure layout shift: run `pnpm export:web` and `pnpm cls` before a launch.

## Layout

- `src/app/`: routes only (Expo Router); every public page has an `/en` twin that re-exports it (the private review page, `/pregled`, is Macedonian only)
- `src/features/<domain>/`: screens, loaders, repositories and data per domain (calculator, recipe, roadmap, mps, supporters, allies, review, sources, about, home)
- `src/components/`, `src/theme/`, `src/i18n/`, `src/lib/`, `src/db/`: shared primitives, design tokens (the only place colours and spacing are defined), the Macedonian and English strings, server and shared helpers, the schema
- `scripts/`: the commands above; `data/`: the Assembly's members as CSV; `public/`: fonts and share cards
- `docs/`: the design spec, the implementation plan, the research notes and the launch checklist

## Licences

Code: MIT ([LICENSE](LICENSE)). Content (texts, graphics, share cards): CC BY 4.0 ([LICENSE-content.md](LICENSE-content.md)).
