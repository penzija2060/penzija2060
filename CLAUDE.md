# Пензија 2060 — project rules

A civic campaign site, Macedonian first and English second, that argues for reforming the Macedonian pension system and recruits people to make it happen. Started by Mihajlo Simevski, a programmer who works in Skopje, with an open invitation to a founding group. Not a party, not a pension company, no money from either. Expo (SDK 58) + Expo Router, **web only** (EAS Hosting, free domain `penzija2060.expo.app` for now). Tooling and conventions come from Tenderko (`~/Code/tenderko`, see its `CLAUDE.md`) and The Big Three. See `AGENTS.md` for general Expo guidance.

Read first: the design spec `docs/superpowers/specs/2026-11-28-penzija-2060-design.md` (section 13, the amendments after external review, overrides the earlier sections) and the implementation plan `docs/superpowers/plans/2026-11-28-penzija-2060-implementation.md`. Research notes are in `docs/research/`; the source PDFs in `docs/research/sources/` (26 MB) are git-ignored.

## Ground rules for the content (read first)

- **The country is "Македонија" (English: "Macedonia"), never "Северна" / "North".** This applies to all our own text: UI, letters, cards, docs. Names copied from sources stay exactly as the source writes them. Research notes under docs/research/ quote sources as written; the country rule applies to our own text.
- **The maintainer is "програмер што работи во Скопје"**, never "од Скопје".
- **Every published number carries a source and a date.** Numbers the UI computes (calculator results, supporter counts) carry their assumptions or their query instead. No unsourced number, no zero that reads as failure.
- **A source is cited two ways.** Pages cite its full `title`; the step cards cite `short ?? publisher` (`Source.short`, a citation of about 60 characters at most in each language, required for every id in a step's `summarySourceIds`).
- **Dry, never mocking.** The recipe blames mechanisms, never people or motives. Munger is never mentioned. "Ниту еден не бил злонамерен" stays.
- **Never partisan or industry-funded.** No party colours; parties are listed alphabetically in neutral grey and never ranked; no pension-company logos; the agreement for organisations excludes political parties.
- **No dark patterns.** No fake urgency, no pre-checked boxes, no counter that includes unconfirmed emails.
- **No personal data beyond an email.** Never an ЕМБГ, never a phone number, never the fund a person is in. Stored about a person: email, HMAC of the email, consent version, language, source page, timestamps, supporter number, token hashes.
- **Non-goals (v1):** donations or payments (funding is 0 denars and the about page says so), supporter accounts, comments or forums, signatures with legal force (Article 71 signatures are given in person), a native app, English-first anything, analytics or third-party scripts of any kind.
- **Sample data stays fake.** No real supporters, endorsements, emails or names in fixtures. The review page's accounts are created from the CLI, never seeded.
- **The maintainer reviews every public string before launch.** The builder drafts the content in both languages; the copy in the mocks is a first draft, not final.
- **Ask the maintainer before:** creating the Expo organisation, `eas init`, any `eas deploy`, creating the GitHub repository, the Neon project or the Resend key. These are outward-facing.
- The repository is public from the first commit. Code is MIT (`LICENSE`), content (text, graphics, share cards) is CC BY 4.0 (`LICENSE-content.md`). Secrets live only in `.env*.local` and EAS environments.

## Tooling

- Package manager is **pnpm 11** (`packageManager` in package.json); node 24 is pinned in `.mise.toml`. Add Expo/RN packages with `npx expo install`, everything else with `pnpm add`. pnpm 11 blocks dependency build scripts: after an install that reports ignored ones, run `pnpm approve-builds` and commit `pnpm-workspace.yaml` (`allowBuilds`).
- Before calling anything done: `pnpm check` (lint, fmt:check, typecheck, test). Lefthook runs format, lint and typecheck on commit and the tests on push; commits follow Conventional Commits (body lines ≤ 100 characters). CI runs on pull requests only (Actions minutes are scarce).
- Jest has two projects (`jest.config.js`): `app` (jest-expo) and `db` (plain Node, for PGlite). Run one test file with `pnpm test --selectProjects app --testPathPattern <name>`. **Do not put `--` before the flags**: pnpm 11 passes the `--` through and Jest then reads the flags as file patterns, so the selection silently does not apply.
- Tests read optional values through `must(value)` from `src/test/must.ts`, never with `!`.
- **oxlint only auto-discovers `.oxlintrc.json(c)` or `oxlint.config.ts`/`.mts`, and a JS config must default-export an object** (`defineConfig({ extends: [...] })`). An `oxlint.config.mjs`, or an array export, is silently ignored and oxlint falls back to defaults. If you touch the config, prove it loads by linting a file with a deliberate `Array<string>` or `x!`. `types/rnx-kit-oxlint-config.d.ts` declares the preset's types so the config is typechecked.
- `oxfmt` ignores `docs/**` (`.oxfmtrc.json`): the spec, plan and research notes keep their own layout, and code blocks in them are reference values.
- Metro's watcher sometimes misses edits made by tools. If the served bundle looks stale, restart with `npx expo start --web --clear`.

## Rendering model (web)

- `web.output: "server"`: pages render per request, so loader data is in the HTML for search engines and link previews. Do **not** set `unstable_useServerRendering`, `unstable_useServerDataLoaders` or `unstable_useServerMiddleware` (deprecated in SDK 58, no effect). The expo-router plugin options in `app.config.ts` are `sitemap: false` and `pageHeaders`.
- **Private pages are never cached:** `/pregled`, `/potvrdi`, `/dobredojde`, `/odjavi` and their `/en` twins get `Cache-Control: no-store` through `pageHeaders` in `app.config.ts` (a loader cannot set page headers, and a `Response` returned from a loader loses its headers when the page renders, so loaders return plain data). They also use `robots: { index: false, follow: false }`.
- **Every route module in `src/app/` starts with `import "@/bootstrap";`.** The renderer evaluates route modules in arbitrary order; without it a `StyleSheet.create` can run before `StyleSheet.configure` and `expo export` fails with "no theme has been selected yet". `index.ts` imports `./src/bootstrap` before `expo-router/entry`; do not reorder it. `src/bootstrap.ts` imports `./unistyles` and `./i18n`.
- **A route declares its own loader.** Expo registers a loader only for `export const loader = …` (or `export function loader`) written in the route file itself; a re-export (`export { loader } from "../x"`) works in `pnpm web` but ships the page with no loader in production (SSR logs `Failed to load loader data … ERR_INVALID_URL`, the HTML has no data, and client navigation gets a 404 from `/_expo/loaders/…`). So the loader lives in `src/features/<domain>/loader.ts`, both route files declare `export const loader = <name>;`, and the `/en` twin re-exports only `default` and `generateMetadata` (those are read at run time and re-export fine). After adding a loader route, check that `pnpm export:web` lists it under "Loaders".
- **`+html.tsx` must render `headNodes` and `bodyNodes`** from `useServerDocumentContext()`. Without them the page ships no client JS and no styles.
- **Unistyles CSS is server-rendered** by `ServerStyles` in `+html.tsx` (`getServerUnistyles`, then `resetServerUnistyles` for the next request). It sits after `children`, because styles are only known once the page has rendered; `src/unistyles.ts` hydrates the client registry from `window.__UNISTYLES_STATE__`. The dev server does not reload `+html.tsx`: restart it after changing that file.
- Every page route exports `generateMetadata` and renders a `DocumentTitle` for client navigation. `generateMetadata` must tolerate `request === undefined` (the CLI pre-renders some paths without one) and then default to `mk`.
- **The URL is the language.** English is a parallel route tree under `/en`; the toggle navigates to the counterpart URL and keeps the query string and hash. No language preference is stored.
- **Fonts are self-hosted** (`public/fonts`, from the Fontsource packages): no request leaves our domain, which the privacy page promises. Never add Google Fonts or any third-party script, style or analytics.
- Local production check: `pnpm export:web && npx expo serve`. Deploy: `pnpm deploy:web` (preview) and `pnpm deploy:web:prod` (the `production` EAS environment); ask first.

## Data and privacy (rules for the code that follows)

- Neon Postgres through Drizzle behind pledges, endorsements, MP positions and milestones; the editorial content (the ten steps, assumptions, sources, agreement, letter, changelog) is typed data in the repo with Macedonian and English text.
- **Fail closed in production.** With `NODE_ENV === "production"` and no `DATABASE_URL`, `EMAIL_HMAC_KEY` or `RATE_LIMIT_SALT`, every loader and API route answers 503 (`StatusError(503)`); with no `RESEND_API_KEY`, `/api/pledge` answers 503 and the join form is hidden behind an "unavailable" notice. Sample data and console-logged emails exist only outside production, and a logged email never contains a token.
- **Every write route** (`/api/pledge`, `/api/endorse`, `/api/potvrdi`, `/api/odjavi`, `/api/review`) checks `isSameOrigin(request)` first and answers 403 otherwise.
- **Two secrets, two jobs.** `EMAIL_HMAC_KEY` makes one address one row and never rotates; `RATE_LIMIT_SALT` keys the rate limiter and may rotate. Rate limiting keys on `cf-connecting-ip` only, uses HMACs, and cleans up expired rows.
- **Confirmation is a page, not a link that confirms.** The email links to `/potvrdi?t=…`, which only renders a button; the button POSTs to `/api/potvrdi`, and only that POST confirms (mail scanners fetch links). The confirmation link is the durable entry: pressing it again on a confirmed pledge re-issues the manage token and shows the same number.
- **Two tokens, with expiry.** A confirm token (hashed, expires after 7 days, replaced by any resend) and a manage token issued on confirmation (hashed) for the welcome page and deletion.
- **Supporter numbers are unique and increasing, not gapless.** A Postgres sequence assigns them in the single UPDATE that confirms. The public count is the number of confirmed supporters; "Ти би бил #N" is one more than the last number ever assigned, never count + 1. Deleting retires the number; the same person may join again and gets a new one.
- **Review page:** `login` and `logout` are actions of `POST /api/review`; sessions are random tokens stored hashed, in a 30-day HttpOnly, SameSite=Lax, Secure cookie.
- **MP positions** are in four categories (за, против, делумно, без одговор), never merged; every one except "no reply" needs a source URL and a date, and the history is kept. **Endorsements** need the submitter's consent to publish and a recorded verification method before approval.
- **Retention** (stated on the privacy page): pending pledges 7 days, confirmed until deletion, the retired number indefinitely, rate-limit rows up to a day, review sessions 30 days. A mechanism deletes the expired rows. Both outbound destinations are named on the page: Neon (Frankfurt) and Resend; nothing else is called from the server.
- **URL inputs win, and are display-only.** On `/presmetaj` a shared link's inputs are never overwritten by the visitor's stored inputs, and never overwrite them: they are only shown until the visitor's first edit, which writes the store and (on `/presmetaj`) the address, after a short debounce so a dragged slider does not hit the browser's `replaceState` limit.
- **Share images are pre-rendered PNGs** under `public/share/` (satori and resvg run only in scripts, never at request time).
- Two deployment environments, `preview` (a Neon preview branch, the test email sender) and `production`, because the build always runs as production and the site fails closed without its variables.

## Design ("Камен", adapted from Tenderko)

- Tokens live in `src/theme/theme.ts`; spec section 6 is the source. Ground `#F4F4F2`, white cards, slate `primary` for buttons, links and the dark band. Nothing else is saturated.
- **Tones carry one meaning each.** Oxblood (`tones.bad`) = a step that was taken, a demand with no progress, against. Copper (`tones.mid`) = now, in draft, partial. Teal (`tones.good`) = 2060, the blueprint, done, good, for. Neutral = a proposal, no reply. Documented exception: step 10, the one not yet taken, is teal, because not taken is the good outcome. **Chips always carry a text label**; severity is never by colour alone.
- **Fonts:** Onest for everything including hero and card figures (weights 400–800); JetBrains Mono only for sources, dates and figures inside tables; Unbounded 900 only for the brand number ("2060" in the wordmark, "Не во 2060.", the ghost year, the supporter number, the 9/10 score).
- Spacing scale 4/8/12/16/24/32/48/64, column max 1240, gutters 16/24/32, sections 96 apart on desktop, 72 tablet, 56 phone. Rule: the gap between two things is larger than any gap inside them.
- Components: pill buttons at least 50 px tall; nav links at least 44 px, wrapping on phones; chips 26 px; cards radius 20, bands 28. Dark is used only for the founding-group band and the slate card on the about page; the hero is never dark.
- Hero: side by side on desktop (copy left, calculator right), stacked below 1024 px. One-time entrance animation only; nothing loops; respect `prefers-reduced-motion`; decorative elements are `aria-hidden`. Motion is disabled by a `prefers-reduced-motion` CSS rule in the base CSS (`src/theme/keyframes.ts`, so it covers the server HTML) and by `useReducedMotion()` on the client.
- Accessibility: WCAG AA contrast on every tone pairing, labels on inputs and sliders, headings in order.

## Styling, i18n, conventions

- Unistyles 3 with tokens from `src/theme/theme.ts`; never RN `StyleSheet`, never hardcoded colours or spacing. The only exception is `scripts/share/cards.tsx` (satori), which uses plain style objects with the same token values. Breakpoints `{ xs, sm, md, lg, xl }` = 0/561/721/1025/1360; web-only CSS under `_web`.
- Unistyles runs through its Metro integration (`withUnistylesConfig` in `metro.config.js`; `babel.config.js` has no Unistyles plugin), so every `react-native` import, including from `node_modules`, resolves to Unistyles components. Without the Babel transform `styles.useVariants({ ... })` no longer changes the stylesheet in place: use its return value (`const variantStyles = styles.useVariants({ variant })`, then `variantStyles.text`), or the variant silently does not apply on web.
- In a dynamic style function, don't mix a plain value and a breakpoint object in one property (`cond ? 16 : { xs: 16 }` fails to type); use breakpoint objects in both branches.
- In a column layout, never put `flexBasis: 0` at `xs` (React Native Web sets `min-height: 0` and the item collapses); make basis and grow responsive.
- Never pass a Unistyles style to a component from `node_modules` (e.g. expo-router `Link`): the raw object leaks into the HTML and breaks hydration. Style a `View` inside or around it.
- `react-native-svg` ignores Unistyles styles on web: give `Svg` explicit `width`/`height` and position it with a styled wrapper `View`.
- The React Compiler is off, because it clashes with Unistyles.
- `src/app/` holds route files only; screens live in `src/features/<domain>/components`, shared primitives in `src/components/ui`, layout chrome in `src/components/layout`.
- `T[]` not `Array<T>`, no non-null `!`, `export default function` for components, no `React.FC`, `Pressable` over touchables, `useEffect` only for true side effects.
- All user-facing strings go through i18n (`src/i18n/en.ts` and `mk.ts`; `mk` is typed against `en`, so a missing key fails typecheck).
- **Numbers: never `Intl` for Macedonian** (Chrome has no `mk` data and silently falls back to en-US). Use `useFormat()` with separators mk `{ group: ".", decimal: "," }` and en `{ group: ",", decimal: "." }`. A number and its unit are glued with a no-break space (U+00A0).
