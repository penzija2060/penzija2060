# Пензија 2060 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

Revision 3, 2026-11-28, after external review (ChatGPT, DeepSeek) and a final package-level review (Claude Fable). Changes from earlier revisions are listed at the end.

**Goal:** Build and launch penzija2060.expo.app, a Macedonian-first, English-second campaign site for pension reform: a calculator-first home page, the ten-step recipe, the roadmap, allies and MP positions, a double-opt-in supporter pledge with numbered supporters, a private review page, and share images.

**Architecture:** One Expo SDK 58 + Expo Router web app with per-request server rendering (`web.output: "server"`): loaders read Neon Postgres through Drizzle for everything that changes weekly (supporters, endorsements, MP positions, roadmap items); editorial content (the ten steps, assumptions, sources, agreement, letter, changelog) is typed data in the repo with Macedonian and English text. API routes handle the pledge, confirmation, deletion, endorsements and the review page's writes. English is a parallel route tree under `/en`. Everything else follows Tenderko's conventions (`~/Code/tenderko/CLAUDE.md`), ported file by file where named.

**Tech Stack:** Expo SDK 58 (expo 58.1.x, expo-router 58.0.x, expo-server ~58.1.0, React 19.3, React Native 0.88, react-native-web 0.21), react-native-unistyles 3.9, react-i18next, zustand + react-native-mmkv (localStorage on web), Drizzle ORM + @neondatabase/serverless (HTTP driver), @electric-sql/pglite for SQL tests, resend, satori + @resvg/resvg-js (scripts only), @testing-library/react-native 14 + test-renderer, pnpm 11, oxlint + oxfmt, lefthook + commitlint, jest-expo, EAS Hosting.

**Spec:** `docs/superpowers/specs/2026-11-28-penzija-2060-design.md`, including its section 13 (amendments after external review); this plan argues from it. Mocks: `.superpowers/brainstorm/35185-1795818804/content/home-v4.html` and `inner-pages.html` (their figures such as "20.700" and "≈ 89.000" were placeholders; the model's values rule). Research: `docs/research/macedonia-facts.md`, `docs/research/prior-art.md`.

## Global Constraints

- Project root `/Users/mihajlosimevski/Code/penzija-2060`. Package manager **pnpm 11** (`packageManager` field); node pinned in `.mise.toml` to `24`; Expo/RN packages added with `npx expo install`, everything else with `pnpm add`. pnpm 11 blocks dependency build scripts: after any install that reports ignored scripts, run `pnpm approve-builds` and commit `pnpm-workspace.yaml`.
- **Expo SDK 58**, pinned: scaffold from `expo-template-blank-typescript@sdk-58`; `web.output: "server"` (per-request rendering). Do **not** set `unstable_useServerRendering`, `unstable_useServerDataLoaders` or `unstable_useServerMiddleware` (deprecated in 58). expo-router plugin options: `{ sitemap: false }`. Types `Metadata`, `GenerateMetadataFunction`, `MiddlewareFunction` and the functions `createServerLoader`, `createStaticLoader` from `expo-router/server`; `MiddlewareSettings`, `StatusError`, `setResponseHeaders`, `origin`, `environment` from `expo-server` (verified: expo-router 58.0.33's `build/server/index.d.ts` exports only those five names). Middleware matcher patterns may contain `[param]` segments. `generateMetadata` tolerates `request === undefined` (the CLI pre-renders some paths without a request) and then defaults to `mk`. The root component in `+html.tsx` receives `pathname` and `params` (verified in `@expo/router-server` 58.0.24 `renderStreamingContent.js`).
- Every route module in `src/app/` starts with `import "@/bootstrap";`. `index.ts` imports `./src/bootstrap` before `expo-router/entry`. `+html.tsx` renders `headNodes` and `bodyNodes` from `useServerDocumentContext()` and the server Unistyles CSS (`getServerUnistyles` then `resetServerUnistyles`) after `children`.
- Every page route exports `generateMetadata` (via `pageMetadata`) and renders `DocumentTitle`. `/pregled`, `/dobredojde`, `/odjavi`, `/potvrdi` and their `/en` twins use `robots: { index: false, follow: false }` and are served with `Cache-Control: no-store` through the expo-router plugin's `pageHeaders` option in `app.config.ts` (`[{ source: "/pregled", headers: { "Cache-Control": "no-store" } }, …]`). A `Response` returned from a loader loses its headers when the page is rendered (expo-server 58.1.0 `vendor/environment/common.js` reads only `result.json()`), so loaders return plain data.
- Styling only with `StyleSheet` from `react-native-unistyles` and tokens from `src/theme/theme.ts`; never RN `StyleSheet`, never hardcoded colours or spacing. Breakpoints `{ xs: 0, sm: 561, md: 721, lg: 1025, xl: 1360 }`. Web-only CSS under `_web`. Never pass a Unistyles style to a `node_modules` component (wrap in a `View`). Exception: `scripts/share/cards.tsx` (satori) uses plain style objects with the same token values.
- Code conventions: `T[]` not `Array<T>`, no non-null `!` (tests use `must(value)` from `src/test/must.ts`, which throws when undefined), `export default function` for components, no `React.FC`, `Pressable` over touchables, `useEffect` only for true side effects, all user-facing strings through i18n, `mk` typed against `en`.
- Copy rules: the country is **"Македонија"** / **"Macedonia"**, never "Северна" / "North". The maintainer is "програмер што работи во Скопје", never "од Скопје". Munger is never mentioned. Tone is dry, never mocking. Every published number carries a source id from the sources registry and a date; numbers the UI computes (calculator results, counts) carry their assumptions or their query instead.
- Numbers: never `Intl` for Macedonian; `useFormat()` with separators mk `{ group: ".", decimal: "," }`, en `{ group: ",", decimal: "." }`. Number and unit glued with ` `.
- Colours mean one thing each: oxblood `#8E1F23` (surface `#F4E3E3`) = a step taken / a demand with no progress / against; copper `#B0662E` (ink `#7A4114`, surface `#F5E6D9`) = now, in draft, partial; teal `#1F8A6A` (ink `#13664E`, surface `#DFF2EC`) = 2060, done, good, for; neutral `#EBEBE7` / `#44494F` = proposal, no reply. Documented exception: step 10, the one not yet taken, is teal, because not taken is the good outcome. Chips always carry a text label. No party colours; parties alphabetical in neutral grey.
- Privacy: no analytics, no third-party scripts, fonts self-hosted. Outbound server calls: the database (Neon) and the email provider (Resend), nothing else. Stored about a person: email, HMAC of the email, consent version, language, source page, timestamps, supporter number, token hashes. The email HMAC uses `EMAIL_HMAC_KEY`, a key that never rotates: its job is uniqueness (one row per address), not secrecy, since the plaintext email sits in the same row until deletion. Client keys for rate limiting are HMACs with `RATE_LIMIT_SALT` and the day; `rate_limits` rows live at most a day. Pending pledges older than 7 days are deleted automatically. Retention is stated on the privacy page (Task 14).
- **Fail closed in production.** `process.env.NODE_ENV === "production"` with no `DATABASE_URL`, no `EMAIL_HMAC_KEY` or no `RATE_LIMIT_SALT` → every loader and API route answers 503 (`StatusError(503)`); with no `RESEND_API_KEY` → `/api/pledge` answers 503 and the join form is hidden behind `join.unavailable`. Development defaults for the two secrets exist only outside production. Every write route (`/api/pledge`, `/api/endorse`, `/api/potvrdi`, `/api/odjavi`, `/api/review`) checks `isSameOrigin(request)` first and answers 403 otherwise. Sample data and console-logged emails exist only when `NODE_ENV !== "production"`; a logged email never contains a token (it logs the path with the token replaced by `…`).
- Public repository from the first commit: secrets only in `.env*.local` and EAS environments; sample data is fake; `docs/research/sources/` is git-ignored. Code MIT, content CC BY 4.0.
- Before any task is called done: `pnpm check` (lint, fmt:check, typecheck, test) passes. Commits follow Conventional Commits. **Ask the maintainer before**: creating the Expo organisation, `eas init`, any `eas deploy`, creating the GitHub repository, creating the Neon project, creating the Resend key.
- **No layout shift.** Nothing that renders or loads after first paint may move or resize anything already painted: text set in a web font does not reflow when the font arrives (metric-matched fallback `@font-face` rules with `size-adjust`, `ascent-override`, `descent-override` and `line-gap-override`, generated by `scripts/fonts.ts`; `font-display: optional` only where metrics cannot be matched), images and embeds carry explicit dimensions, client-only UI (`useHydrated` branches, stored calculator inputs, live counts) renders into space the server HTML already reserved, animations use `transform` and `opacity` only, and no component branches on viewport size in JS (responsive values are Unistyles breakpoint objects, which compile to media queries). Measured, not assumed: `pnpm cls <origin>` (`scripts/cls.ts`, puppeteer-core driving the installed Chrome) must report CLS 0.00 for every route at 1440×900 and 390×844 under slow-network throttling, before and after hydration; a shift that cannot be removed is listed in the task report with its cause and size.


## Review Focus

Inputs the spec implies but no feature test exercises on its own; each has a pinned test in the task that owns the code.

1. Calculator edge inputs: age 63 (12 months), salary `0`, empty or non-numeric fields, salary above 300,000. Expected: finite numbers, "0 ден." for zero salary, defaults for non-numeric input, clamping for out-of-range numbers, never `NaN`/`Infinity` on screen. (Task 4)
2. A pledge for an email that is pending, confirmed, or deleted; two simultaneous pledges for the same email. Expected: pending → a new link is sent and the old one stops working; confirmed → nothing is sent; deleted → the person may join again and gets a new number (the old number stays retired); simultaneous → one row. The response is the same generic "check your email" in every case. (Task 8)
3. The confirmation link is fetched by a mail scanner, opened twice, or opened after expiry. Expected: a GET never confirms; the second POST shows the same number; an expired token shows "link expired, join again", never a 500. (Task 8)
4. `/recept/0`, `/recept/11`, `/recept/abc`, `/en/recept/11`. Expected: HTTP 404 with the not-found page, in the language of the URL. (Task 10)
5. Two confirmations racing. Expected: two distinct numbers; the public count equals the number of confirmed rows; "Ти би бил #N" is one more than the last number ever assigned, not count + 1. (Task 8, Task 9)

---

### Task 1: Scaffold, tooling and repository

**Files:**
- Create: `package.json`, `app.config.ts`, `index.ts`, `babel.config.js`, `metro.config.js`, `tsconfig.json`, `jest.config.js`, `oxlint.config.mts`, `.oxfmtrc.json`, `lefthook.yml`, `commitlint.config.mjs`, `pnpm-workspace.yaml`, `.mise.toml`, `eas.json`, `.gitignore`, `.env.example`, `LICENSE`, `LICENSE-content.md`, `CLAUDE.md`, `AGENTS.md`, `README.md`, `types/rnx-kit-oxlint-config.d.ts`, `src/bootstrap.ts`, `src/unistyles.ts`, `src/theme/theme.ts`, `src/test/must.ts`, `src/app/_layout.tsx`, `src/app/+html.tsx`, `src/app/index.tsx`, `src/app/+not-found.tsx`
- Test: `src/theme/__tests__/theme.test.ts`

**Interfaces:**
- Produces: `lightTheme`, `breakpoints`, `tones`, `AppTheme`, `Tone` from `src/theme/theme.ts` (token names in step 3); `must<T>(value: T | undefined | null, what?: string): T`; `@/` alias to `src/`; scripts `web`, `typecheck`, `lint`, `lint:fix`, `fmt`, `fmt:check`, `test`, `check`, `export:web`, `deploy:web`, `deploy:web:prod`.

- [ ] **Step 1: Create the Expo app in place, pinned to SDK 58**

Run from `/Users/mihajlosimevski/Code/penzija-2060` (the `docs/` folder already exists; scaffold into a temporary directory and move files in, without its `.git`):
```bash
TMP=$(mktemp -d) && npx create-expo-app@5 "$TMP/p2060" --template blank-typescript@sdk-58 && rsync -a --exclude node_modules --exclude .git "$TMP/p2060/" /Users/mihajlosimevski/Code/penzija-2060/ && rm -rf "$TMP"
cd /Users/mihajlosimevski/Code/penzija-2060 && git init && printf '[tools]\nnode = "24"\n' > .mise.toml
```
Replace `package.json` scripts and `packageManager` with Tenderko's (`~/Code/tenderko/package.json`: `start`, `web`, `typecheck`, `lint`, `lint:fix`, `fmt`, `fmt:check`, `test` = `NODE_OPTIONS=--experimental-vm-modules jest --passWithNoTests`, `check`, `export:web`, `deploy:web`, `deploy:web:prod`), name `penzija-2060`, version `0.1.0`, `"packageManager": "pnpm@11.0.8"`. Delete `package-lock.json`. Verify `grep '"expo"' package.json` shows `~58.`.

- [ ] **Step 2: Install dependencies**

```bash
npx expo install expo-router expo-server expo-constants expo-linking expo-status-bar expo-clipboard react-native-web react-dom @expo/metro-runtime react-native-safe-area-context react-native-screens react-native-svg react-native-unistyles react-native-nitro-modules react-native-edge-to-edge react-native-mmkv
pnpm add i18next react-i18next zustand drizzle-orm @neondatabase/serverless resend
pnpm add -D typescript @types/react @types/jest@^29 jest@^29.7.0 jest-expo babel-preset-expo @testing-library/react-native test-renderer oxlint oxfmt @rnx-kit/oxlint-config eslint lefthook @commitlint/cli @commitlint/config-conventional drizzle-kit @electric-sql/pglite tsx @types/node dotenv satori @resvg/resvg-js @fontsource/onest @fontsource/jetbrains-mono @fontsource/unbounded
pnpm approve-builds
```
Expected: expo `58.1.x`, expo-router `58.0.x`, react-native `0.88.x`, react-native-unistyles `3.9.x`, `@testing-library/react-native` `14.x`, jest `29.7.x` (Jest 30 renamed `--testPathPattern` to `--testPathPatterns`; every "Run:" line in this plan uses the Jest 29 flag, as Tenderko does, and jest-expo 58 accepts 29). If Unistyles' install insists on `react-native-reanimated`, add it with `npx expo install react-native-reanimated react-native-worklets` and the Reanimated babel plugin; otherwise leave it out (Tenderko runs without it). `react-native-mmkv` 4 has a web implementation (`src/web/getLocalStorage.ts`, localStorage), as Big Three and Tenderko use in production.

- [ ] **Step 3: Copy the tooling and conventions from Tenderko and Big Three**

Copy verbatim, then edit names: `~/Code/tenderko/{tsconfig.json,babel.config.js,oxlint.config.mts,.oxfmtrc.json,lefthook.yml,commitlint.config.mjs,pnpm-workspace.yaml,eas.json,.gitignore,types/rnx-kit-oxlint-config.d.ts,jest.config.js,metro.config.js}`. In `metro.config.js` set `IGNORED = ["dist", "review"]`. In `.gitignore` add `docs/research/sources/`, `review/`, `.superpowers/`. Write `.env.example` with names only: `DATABASE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_HMAC_KEY` (never rotate), `RATE_LIMIT_SALT`, `PUBLIC_ORIGIN`, `VIBER_URL`, `CONTACT_EMAIL`, `SAMPLE_DATA` (set to `1` to force sample mode in development).

`app.config.ts` (`ExpoConfig`): `name: "Пензија 2060"`, `slug: "penzija-2060"`, `scheme: "penzija2060"`, `userInterfaceStyle: "light"`, `web: { bundler: "metro", output: "server" }`, `plugins: [["expo-router", { sitemap: false, pageHeaders: NO_STORE_PAGES }]]` where `NO_STORE_PAGES` maps `/pregled`, `/potvrdi`, `/dobredojde`, `/odjavi` and their `/en` twins to `{ "Cache-Control": "no-store" }`, `experiments: { typedRoutes: true }`. No `owner` and no `extra.eas.projectId` until Task 19.

`babel.config.js`: preset `babel-preset-expo`, plugin `["react-native-unistyles/plugin", { root: "src" }]`. `src/test/must.ts`: the `must` helper.

- [ ] **Step 4: Write the theme test**

`src/theme/__tests__/theme.test.ts`:
```ts
import { breakpoints, lightTheme, tones } from "@/theme/theme";
test("breakpoints match the spec", () => expect(breakpoints).toEqual({ xs: 0, sm: 561, md: 721, lg: 1025, xl: 1360 }));
test("tones carry one meaning each", () => {
  expect(tones.bad.mark).toBe("#8E1F23"); expect(tones.mid.ink).toBe("#7A4114");
  expect(tones.good.surface).toBe("#DFF2EC"); expect(tones.neutral.ink).toBe("#44494F");
});
test("spacing scale and column", () => {
  expect(Object.values(lightTheme.space)).toEqual([4, 8, 12, 16, 24, 32, 48, 64]);
  expect(lightTheme.layout.maxWidth).toBe(1240);
});
```

- [ ] **Step 5: Run the test to verify it fails**

Run: `pnpm test --selectProjects app --testPathPattern theme`  Expected: FAIL, module `@/theme/theme` not found.

- [ ] **Step 6: Write `src/theme/theme.ts`**

Start from `~/Code/tenderko/src/theme/theme.ts` (keep `breakpoints`, `scaled`, `card`, `space`, `radius` with `pill`, `layout`, `typography`, `AppTheme`, `Tone`). Set: `colors` = background `#F4F4F2`, card `#FFFFFF`, line `#E3E3DF`, soft `#EBEBE7`, track `#E9E9E5`, ink `#1F2328`, body `#44494F`, muted `#565B62`, faint `#9A9EA4`, primary `#3D4754`, primaryHover `#2F3742`, onPrimary `#FFFFFF`, onPrimaryMuted `#E3E6EA`, highlight `#F0D9C2`, ghost `#EAEAE6`, ghostPhone `#EDEDE9`, tableHead `#F8F8F6`. `tones` = bad `{ mark: "#8E1F23", ink: "#8E1F23", surface: "#F4E3E3", line: "#DDB3B3" }`, mid `{ mark: "#B0662E", ink: "#7A4114", surface: "#F5E6D9", line: "#E5C7AE" }`, good `{ mark: "#1F8A6A", ink: "#13664E", surface: "#DFF2EC", line: "#B5DDD0" }`, neutral `{ mark: "#9A9EA4", ink: "#44494F", surface: "#EBEBE7", line: "#E3E3DF" }`. `fonts` = body `"Onest, 'Helvetica Neue', Arial, sans-serif"`, mono `"'JetBrains Mono', ui-monospace, monospace"`, display `"Unbounded, Onest, sans-serif"`. `layout.maxWidth: 1240`, gutter `{ xs: 16, sm: 24, md: 32 }`, section `{ xs: 56, md: 72, lg: 96 }`. `typography`: display `scaled({ xs: 40, md: 52, lg: 64 }, 1.05)`, heroSentence `scaled({ xs: 36, md: 44, lg: 48 }, 1.05)`, heroDisplay `scaled({ xs: 60, md: 72, lg: 88 }, 0.95)`, h1 `scaled({ xs: 34, md: 44, lg: 52 }, 1.08)`, h2 `scaled({ xs: 26, md: 32, lg: 36 }, 1.15)`, h3 `scaled({ xs: 20, lg: 24 }, 1.2)`, stat `scaled({ xs: 30, lg: 40 }, 1.1)`, lead `scaled({ xs: 17, lg: 19 }, 1.55)`, body `{ fontSize: 16, lineHeight: 25 }`, caption `{ fontSize: 14, lineHeight: 20 }`, small `{ fontSize: 13, lineHeight: 18 }`, micro `{ fontSize: 12, lineHeight: 16 }`.

- [ ] **Step 7: Bootstrap, Unistyles, html, root layout, placeholder index**

Copy `~/Code/tenderko/src/{bootstrap.ts,unistyles.ts,app/+html.tsx,app/_layout.tsx,app/+not-found.tsx}` and `index.ts`. In `+html.tsx` set `lang="mk"` for now (Task 3 makes it per request), `FONTS_CSS = "/fonts/fonts.css"`, `PRELOAD` empty until Task 2. `_layout.tsx` renders `<Slot />` inside a `View` with `theme.colors.background`. `src/app/index.tsx`: `import "@/bootstrap";` and a `Text` "Пензија 2060". `bootstrap.ts` imports `./unistyles` only until Task 3 adds `./i18n`.

- [ ] **Step 8: Run the test, typecheck, lint and a web export**

Run: `pnpm check && pnpm export:web && ls dist/server dist/client`
Expected: all green; both folders exist. If `oxlint` reports zero rules loaded, prove the config loads by linting a file containing `const x: Array<string> = []` (must error), per Big Three's CLAUDE.md.

- [ ] **Step 9: Licences, docs and first commit**

`LICENSE`: MIT, copyright 2026 Mihajlo Simevski. `LICENSE-content.md`: texts, graphics and share cards are CC BY 4.0 with attribution "Пензија 2060 (penzija2060.expo.app)". `CLAUDE.md`: Tenderko's structure rewritten for this project from the spec's sections 2, 3, 6, 13 and this plan's Global Constraints; `AGENTS.md` copied from Big Three with pnpm commands. `README.md`: what it is, `pnpm install && pnpm web`, `cp .env.example .env.local`, layout of `src/`, link to the spec.
```bash
git add -A && git commit -m "feat: scaffold Пензија 2060 on Expo SDK 58 with Tenderko tooling"
```

### Task 2: Fonts and the UI kit

**Files:**
- Create: `scripts/fonts.ts`, `public/fonts/*` (generated), `src/hooks/{useHover,useHydrated,useReducedMotion}.ts`, `src/components/ui/{Text,Heading,Button,Chip,Icon,Wordmark,BrandNumber,CopyButton}.tsx`, `src/components/layout/{Page,SiteHeader,SiteFooter,Grid,SectionHead,Band,Rise,DocumentTitle}.tsx`
- Modify: `src/app/+html.tsx` (preload list), `package.json` (`"fonts": "tsx scripts/fonts.ts"`)
- Test: `src/components/ui/__tests__/chip.test.tsx`

**Interfaces:**
- Produces: `Text` (`variant?: "body" | "strong" | "label" | "caption" | "small" | "mono"`), `Heading` (`level: "display" | "h1" | "h2" | "h3"`), `Button` (`label`, `icon?`, `variant?: "primary" | "secondary" | "onDark"`, `size?: "md" | "sm"`), `Chip` (`label`, `tone?: Tone`), `BrandNumber` (`children`, `size: number`, `color?: "teal" | "ink" | "oxblood" | "ghost"`; Unbounded 900), `Icon` (`name: IconName`), `Wordmark`, `Page` (`children`), `SiteHeader`, `SiteFooter`, `Grid` (`columns: Responsive`), `SectionHead` (`title`, `lead?`, `aside?`), `Band` (`title`, `text`, `action`), `Rise` (`children`, `delayMs?`; one-time entrance, CSS keyframes on web, disabled by `useReducedMotion()`), `DocumentTitle`, `useHydrated()` (false in server HTML, true once scripts run), `useReducedMotion()`.

- [ ] **Step 1: Port the fonts script and generate the fonts**

Copy `~/Code/tenderko/scripts/fonts.ts`; set `FAMILIES = [{ pkg: "onest", weights: [400, 500, 600, 700, 800] }, { pkg: "jetbrains-mono", weights: [500, 700] }, { pkg: "unbounded", weights: [700, 900] }]`, subsets `["cyrillic", "cyrillic-ext", "latin", "latin-ext"]` (Unbounded 5.3.0 ships cyrillic and cyrillic-ext for 700 and 900). Run `pnpm fonts`. Set `PRELOAD` in `+html.tsx` to the generated Onest 400 and 800 cyrillic file names.

- [ ] **Step 2: Write the Chip test**

```tsx
import { render, screen } from "@testing-library/react-native";
test("a chip always renders its label text", () => {
  render(<Chip label="Направено" tone="bad" />);
  expect(screen.getByText("Направено")).toBeTruthy();
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `pnpm test --testPathPattern chip`  Expected: FAIL, `Chip` not found.

- [ ] **Step 4: Port and adapt the components**

Copy from `~/Code/tenderko/src/components/ui/{Text,Heading,Button,Chip,Icon,CopyButton}.tsx` (`CopyButton` uses `expo-clipboard`, installed in Task 1), `~/Code/tenderko/src/components/layout/{Page,SiteHeader,SiteFooter,Grid,DocumentTitle}.tsx`, `~/Code/tenderko/src/hooks/{useHover,useHydrated}.ts`. `Rise` is a **rewrite, not a port**: Big Three's `Rise.tsx` is built on Reanimated, which this project does not install; write it as a plain `View` whose `_web` style sets `animationName` keyframes (opacity 0 → 1, translateY 14px → 0, 600 ms ease-out, `animationDelay` from `delayMs`, `animationFillMode: "both"`) and renders children unanimated when `useReducedMotion()` is true or on native. Changes: `Text` adds `small`; `Button` adds `size: "sm"` (minHeight 40, paddingHorizontal 16, fontSize 14) and keeps `minHeight: 50` for `md`; `Wordmark` = "Пензија" Onest 800 + "2060" `BrandNumber` teal; `BrandNumber` uses `theme.fonts.display`, weight `"900"`, letterSpacing `-0.02 * size`; `SectionHead` = Tenderko's `sectionHead` styles as a component; `Band` = Tenderko's `band` styles with an `onDark` button; `useReducedMotion` = web `matchMedia("(prefers-reduced-motion: reduce)")`, false elsewhere. `SiteHeader`: wordmark left, nav right wrapping, link min height 44, a slot for `LanguageToggle` (Task 3). `SiteFooter`: one caption line and wrapping links (filled in Task 14). `Icon` keeps Tenderko's set plus `arrowRight`, `check`, `share`, `copy`, `external`.

- [ ] **Step 5: Run the test and check**

Run: `pnpm check`  Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat(ui): self-hosted fonts and the Камен-derived UI kit"
```

### Task 3: i18n with English by URL

**Files:**
- Create: `src/i18n/{languages,en,mk,index,format,localize,route,types,i18next.d}.ts`, `src/i18n/provider.tsx`, `src/lib/storage.ts`, `src/lib/metadata.ts`, `src/components/layout/LanguageToggle.tsx`
- Modify: `src/bootstrap.ts` (import `./i18n`), `src/app/_layout.tsx` (provider), `src/app/+html.tsx` (`lang`)
- Test: `src/i18n/__tests__/{route,format,metadata}.test.ts`

**Interfaces:**
- Produces: `Language = "mk" | "en"`, `defaultLanguage = "mk"`, `languages`, `languageCodes`, `isLanguage`, `LocalizedText`; `routeLanguage(pathname: string): Language` (`/en` or `/en/...` → `en`, else `mk`); `stripLanguage(pathname): string` (`/en/recept/3` → `/recept/3`, `/en` → `/`); `localizedHref(path: string, language: Language): string` (`("/recept/3","en")` → `/en/recept/3`, `("/", "en")` → `/en`, `("/x","mk")` → `/x`; a `path` carrying `?query#hash` keeps both: `("/presmetaj?vozrast=45#r", "en")` → `/en/presmetaj?vozrast=45#r`); `useLanguage(): Language`; `useFormat()` (`number`, `percent`, `denars`, `date`, `years(n)`); `useLocalize()`; `siteTitle(title?: string): string` (`"X — Пензија 2060"` or the document title); `pageMetadata({ language, path, title?, description?, image? }): Metadata` with `alternates: { canonical, languages: { mk, en } }`, `openGraph.locale` `mk_MK` / `en_US`; `notFoundMetadata(language)`; `en`/`mk` string trees (`mk: typeof en`).
- Convention produced (amended after Task 6): for every page `src/app/<path>.tsx` there is `src/app/en/<path>.tsx`. Expo registers a loader only when the route file itself declares `export const loader`, so a loader is never re-exported: it lives in `src/features/<domain>/loader.ts` and BOTH route files declare `export const loader = <name>`; `default` and `generateMetadata` are re-exported (`export { default, generateMetadata } from "../<path>";`). Loaders and `generateMetadata` derive the language with `languageFromRequest(request)`.
- No stored language preference: the URL is the choice (spec amendment 13.7).

- [ ] **Step 1: Write the tests**

`route.test.ts`: the examples in Interfaces as `expect(...).toBe(...)`, plus `routeLanguage("/english")` → `"mk"`, and `localizedHref("/pratenici?partija=ВЛЕН", "en")` → `"/en/pratenici?partija=ВЛЕН"`.
`format.test.ts`: `formatNumber(1247, mk)` → `"1.247"`, `formatNumber(12.5, mk, 1)` → `"12,5"`, `formatNumber(1247, en)` → `"1,247"`, `years(1, "mk")` → `"1 година"`, `years(21, "mk")` → `"21 година"`, `years(11, "mk")` → `"11 години"`, `years(2, "en")` → `"2 years"`.
`metadata.test.ts`: `pageMetadata({ language: "en", path: "/recept/3", title: "Step 3" })` has `alternates.languages.mk === "/recept/3"`, `alternates.languages.en === "/en/recept/3"`, `openGraph.locale === "en_US"`, `title === siteTitle("Step 3")`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test --testPathPattern src/i18n`  Expected: FAIL.

- [ ] **Step 3: Implement**

Port `~/Code/tenderko/src/i18n/{languages,format,localize,types,i18next.d,index}.ts` and `~/Code/tenderko/src/lib/storage.ts` (MMKV id `penzija2060`; used by Task 6's calculator store). New `route.ts` with the three functions (`localizedHref` splits `?` and `#` off before prefixing). `provider.tsx`: `LanguageProvider` reads `usePathname()`, builds `useMemo(() => i18n.cloneInstance({ lng, initAsync: false }), [lng])`, wraps children in `I18nextProvider`, and in an effect sets `document.documentElement.lang = lng` on web; `useLanguage()` returns `lng`. `useFormat` reads the language from `useTranslation().i18n.language`. `LanguageToggle`: two pills; pressing navigates with `router.replace(localizedHref(stripLanguage(pathname) + search + hash, code))` using `useGlobalSearchParams`/`window.location.hash` on web. `+html.tsx`: declare the root component as `Root({ children, pathname }: PropsWithChildren<{ pathname?: string; params?: Record<string, string> }>)` and set `lang={routeLanguage(pathname ?? "/")}`; `@expo/router-server` 58 renders `<Root pathname={pathname} params={params}>`, so the server HTML of every `/en` page carries `lang="en"`. `metadata.ts`: Tenderko's `pageMetadata` with `language`, `path`, `alternates`, both locales and `siteTitle`; `generateMetadata` implementations call `routeLanguage(request ? new URL(request.url).pathname : "/")`. `en.ts` starts with `app`, `nav`, `common`, `footer`; `mk.ts` mirrors it. `_layout.tsx` wraps `<Slot />` in `LanguageProvider`.

- [ ] **Step 4: Run the tests and check**

Run: `pnpm check`  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(i18n): Macedonian at the root, English under /en, per-request language"
```

### Task 4: Calculator model

**Files:**
- Create: `src/features/calculator/{assumptions,model}.ts`
- Test: `src/features/calculator/__tests__/model.test.ts`

**Interfaces:**
- Produces (`model.ts`): `type Inputs = { age: number; salary: number }`; `DEFAULT_INPUTS: Inputs = { age: 30, salary: 72500 }`; `clampInputs(raw: { age?: unknown; salary?: unknown }): Inputs` (a value that is not a finite number → the default; a finite number → clamped: age to an integer in 20..63, salary to 0..300000); `simulateBalance(inputs, scenario: Scenario): number`; `monthlyPension(balance: number): number`; `compare(inputs): Comparison` where `Comparison = { today: number; blueprint: number; difference: number; entryFeeCost: number; allocationCost: number; delayCost: number }` (monthly pensions in MKD; costs are balances at 64 in MKD). `monthlyPension` is an illustrative monthly equivalent (balance ÷ 193 months), not a forecast; the UI says so (`calculator.illustrative`).
- Produces (`assumptions.ts`): `CONTRIBUTION_RATE = 0.06`, `RETIREMENT_AGE = 64`, `PAYOUT_MONTHS = 193`, `TRANSFER_DELAY_MONTHS = 1.75`, `REAL_RETURNS = { domesticBonds: 0.01, globalEquity: 0.05, globalBonds: 0.015, deposits: 0.005 }`, `Scenario = { annualReturn(age: number): number /* net of assetFee */; entryFee: number }`, `TODAY: Scenario` (65% domestic bonds, 30% foreign funds at `globalEquity`, 5% deposits; asset fee 0.0036; entry fee 0.017), `BLUEPRINT: Scenario` (`equityShare(age)` = `0.9` to 40, `0.9 - 0.022 * (age - 40)` to 65, `0.35` after; equities at `globalEquity`, the rest at `globalBonds`; asset fee 0.0015; entry fee 0), `TODAY_FEES_BLUEPRINT_ALLOCATION: Scenario` (blueprint returns, today's asset fee, today's entry fee). Each constant carries a comment with its source id (`mapas-q4-2025`, `mapas-ar-2024`, `spec-glide-path`, `dzr-piom-2024`), and Task 5's structured `ASSUMPTIONS` references the same ids.

- [ ] **Step 1: Write the tests**

Reference values were computed independently (a 20-line Python replica of the formulas, 2026-11-28): default inputs → today ≈ 12,490, blueprint ≈ 17,930, difference ≈ 5,440; entryFeeCost ≈ 41,700; allocationCost ≈ 847,000; delayCost ≈ 6,370.
```ts
test("defaults land near the reference values", () => {
  const c = compare(DEFAULT_INPUTS);
  expect(c.today).toBeGreaterThan(11500); expect(c.today).toBeLessThan(13500);
  expect(c.blueprint).toBeGreaterThan(16500); expect(c.blueprint).toBeLessThan(19500);
  expect(c.difference).toBeCloseTo(c.blueprint - c.today, 6);
});
test("more salary, more pension; blueprint beats today at every age", () => {
  for (const age of [20, 30, 45, 55, 63]) {
    const a = compare({ age, salary: 50000 }), b = compare({ age, salary: 100000 });
    expect(b.today).toBeGreaterThan(a.today); expect(a.blueprint).toBeGreaterThan(a.today);
  }
});
test("non-numeric input defaults, out-of-range input clamps, zero salary is valid", () => {
  expect(clampInputs({ age: "abc", salary: NaN })).toEqual(DEFAULT_INPUTS);
  expect(clampInputs({ age: 70, salary: 1e9 })).toEqual({ age: 63, salary: 300000 });
  expect(clampInputs({ age: 19.6, salary: -5 })).toEqual({ age: 20, salary: 0 });
  expect(compare({ age: 30, salary: 0 })).toEqual(expect.objectContaining({ today: 0, blueprint: 0, entryFeeCost: 0 }));
  for (const v of Object.values(compare({ age: 63, salary: 300000 }))) expect(Number.isFinite(v)).toBe(true);
});
test("entry fee cost matches the reference", () => {
  const c = compare(DEFAULT_INPUTS);
  expect(c.entryFeeCost).toBeGreaterThan(38000); expect(c.entryFeeCost).toBeLessThan(46000);
});
test("allocation dominates, delay is small but positive", () => {
  const c = compare(DEFAULT_INPUTS);
  expect(c.allocationCost).toBeGreaterThan(10 * c.entryFeeCost);
  expect(c.delayCost).toBeGreaterThan(4000); expect(c.delayCost).toBeLessThan(9000);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test --testPathPattern calculator`  Expected: FAIL.

- [ ] **Step 3: Implement**

`simulateBalance`: monthly loop from `age` to `RETIREMENT_AGE`: `balance = balance * (1 + r/12) + salary * CONTRIBUTION_RATE * (1 - entryFee)` with `r = scenario.annualReturn(age + m/12)`. `monthlyPension = balance / PAYOUT_MONTHS`. `compare`: `today`, `blueprint` as pensions; `entryFeeCost = simulate(TODAY with entryFee 0) − simulate(TODAY)`; `allocationCost = simulate(TODAY_FEES_BLUEPRINT_ALLOCATION) − simulate(TODAY)`; `delayCost = simulate(TODAY) − simulate(TODAY with each contribution multiplied by (1 + r/12)^(−TRANSFER_DELAY_MONTHS))`. No rounding in the model.

- [ ] **Step 4: Run the tests**

Run: `pnpm test --testPathPattern calculator`  Expected: PASS. Then `pnpm check`.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(calculator): real-terms model with today's and the 2060 scenario"
```

### Task 5: Editorial content as data

**Files:**
- Create: `src/features/sources/data/sources.ts`, `src/features/recipe/data/{types,steps}.ts`, `src/features/calculator/data/{assumptions,presets}.ts`, `src/features/roadmap/data/{law,seed}.ts`, `src/features/allies/data/agreement.ts`, `src/features/mps/data/letter.ts`, `src/features/about/data/changelog.ts`
- Modify: `src/i18n/{en,mk}.ts` (all page strings: `home.*`, `calculator.*`, `recipe.*`, `path.*`, `allies.*`, `mps.*`, `about.*`, `privacy.*`, `sources.*`, `join.*`, `review.*`, `notFound.*`)
- Test: `src/features/recipe/__tests__/content.test.ts`

**Interfaces:**
- Produces: `Source = { id: string; title: LocalizedText; publisher: string; url: string; checkedOn: string }`, `SOURCES`, `sourceById(id)`; `Step = { n: number; slug: string; title: LocalizedText; definition: LocalizedText; done: boolean; since?: string; facts: { label: LocalizedText; value: LocalizedText; sourceIds: string[] }[]; why: LocalizedText; instead: { rule: LocalizedText; countries: { name: LocalizedText; what: LocalizedText }[]; draftStatus: "none" | "draft" | "partial" | "here"; draftNote: LocalizedText; sourceIds: string[] }; cost?: "entryFee" | "allocation" | "delay" }`, `STEPS`, `stepByNumber(n: number): Step | undefined`; `ASSUMPTIONS: { id: string; text: LocalizedText; sourceIds: string[] }[]` (one entry per constant in Task 4, same ids); `PRESETS: { key: "minimum" | "average" | "high"; salary: number; label: LocalizedText; sourceIds: string[] }[]` = 34,570 (`ujp-bases-2026`), 72,500 (`sso-wages-2026`), 120,000 (no source: a round number, `sourceIds: []`, label says "пример"); `LAW_STEPS`; `ROADMAP_SEED` (10 milestones: six "now", four "later"; 11 demands: five "now", six "later"; 21 items); `AGREEMENT: LocalizedText[]` (five sentences), `AGREEMENT_NOTE`, `AGREEMENT_CONSENT: LocalizedText` (the publish-permission sentence the form shows); `MP_LETTER`; `CHANGELOG` starting with the three 2026-11-27/28 corrections from the spec.

- [ ] **Step 1: Write the content integrity test**

```ts
test("ten steps, numbered 1..10, nine done", () => { expect(STEPS.map(s => s.n)).toEqual([1,2,3,4,5,6,7,8,9,10]); expect(STEPS.filter(s => s.done)).toHaveLength(9); });
test("every fact, instead-rule, assumption and preset cites a known source", () => {
  const ids = [...STEPS.flatMap(s => [...s.facts.flatMap(f => f.sourceIds), ...s.instead.sourceIds]), ...ASSUMPTIONS.flatMap(a => a.sourceIds), ...PRESETS.flatMap(p => p.sourceIds)];
  expect(ids.filter(id => !sourceById(id))).toEqual([]);
});
test("every source has an ISO date and an https url", () => { for (const s of SOURCES) { expect(s.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(s.url).toMatch(/^https:\/\//); } });
test("no 'Северна' / 'North' in our own text", () => { expect(JSON.stringify([STEPS, AGREEMENT, CHANGELOG, LAW_STEPS, ASSUMPTIONS, mk, en])).not.toMatch(/Северна Македонија|North Macedonia/); });
test("step 1 wording", () => expect(must(stepByNumber(1)).title.mk).toBe("Намали ги придонесите, но не и ветувањата"));
test("cost blocks only where the model can derive them", () => { expect(STEPS.filter(s => s.cost).map(s => s.n)).toEqual([3, 4, 5, 6]); });
test("roadmap seed has 21 items with unique keys", () => { expect(ROADMAP_SEED).toHaveLength(21); expect(new Set(ROADMAP_SEED.map(i => i.key)).size).toBe(21); });
```

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm test --testPathPattern content`  Expected: FAIL.

- [ ] **Step 3: Write the content**

Draft all ten steps in Macedonian and English from `docs/research/macedonia-facts.md` and the spec's section 2 table, using the mock's titles and one-line facts as the first draft, expanding each into 3–5 facts, a "why" paragraph, the "instead" rule and two countries. Steps 4 and 5 share `cost: "allocation"`. The sources registry holds every document the research cites (MAPAS 2024 annual report, MAPAS Q4-2025 report, Finance Think PS61, Fiscal Council evaluation, DZR PIOM audit 23.06.2026, DZR ageing audit, World Bank PFR, IMF Article IV 2025 and 2026, EU 2025 report, Official Gazette 148/2026 and 245/2018, PIOM statistics 09.2026, ENER draft 22.11.2026, Constitution via WIPO Lex, Law on Referendum 81/2005, Trusti fee page, ADPF/MAPAS returns note, UJP 2026 bases, SSO wages 2026, spec glide path) with `checkedOn` = the research date. Write all UI strings for every page in the spec's route table, Macedonian first, English second; include `calculator.illustrative` ("Илустративен месечен износ, не прогноза" / "An illustrative monthly amount, not a forecast") and `join.unavailable`, `join.previewNotice`, `join.checkEmail`, `join.expired`, `join.invalid`, `join.pending`, `join.deleted`.

- [ ] **Step 4: Run tests and check**

Run: `pnpm check`  Expected: PASS (typecheck proves `mk` has every `en` key).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "content: ten steps, sources registry, assumptions, roadmap seed, agreement, letter, changelog, UI strings"
```

### Task 6: Calculator UI and the `/presmetaj` page

**Files:**
- Create: `src/features/calculator/store.ts`, `src/features/calculator/utils/params.ts`, `src/features/calculator/components/{NumberField,CalculatorInputs,ResultBars,Difference,AssumptionsList,CalculatorPanel,CalculatorScreen}.tsx`, `src/app/presmetaj.tsx`, `src/app/en/presmetaj.tsx`
- Test: `src/features/calculator/__tests__/{params,resolve}.test.ts`

**Interfaces:**
- Produces: `useCalculatorStore()` (zustand + MMKV, `skipHydration: true`; `{ inputs: Inputs | null; set(inputs): void }`); `inputsFromParams(params): Inputs | null` (`vozrast`, `plata`; `null` when neither is present; otherwise `clampInputs`); `paramsFromInputs(inputs): string`; `resolveInputs({ url, stored }: { url: Inputs | null; stored: Inputs | null }): Inputs` (URL wins; then stored; then defaults); `CalculatorPanel({ initial: Inputs; fromUrl: boolean; compact?: boolean; children?: ReactNode })`; `AssumptionsList({ full?: boolean })`; the assumptions section on `/presmetaj` has `nativeID="pretpostavki"`.

- [ ] **Step 1: Write the tests**

`params.test.ts`: `inputsFromParams({ vozrast: "45", plata: "90000" })` → `{ age: 45, salary: 90000 }`; `inputsFromParams({})` → `null`; `inputsFromParams({ vozrast: ["1","2"] })` → `DEFAULT_INPUTS`; `paramsFromInputs({ age: 45, salary: 90000 })` → `"vozrast=45&plata=90000"`.
`resolve.test.ts`: `resolveInputs({ url: { age: 45, salary: 90000 }, stored: { age: 30, salary: 50000 } })` → the url inputs; `resolveInputs({ url: null, stored: { age: 30, salary: 50000 } })` → stored; `resolveInputs({ url: null, stored: null })` → `DEFAULT_INPUTS`.

- [ ] **Step 2: Run to verify they fail**

Run: `pnpm test --testPathPattern 'params|resolve'`  Expected: FAIL.

- [ ] **Step 3: Implement**

`NumberField`: label, `TextInput` with `inputMode="numeric"`, unit, and on web a DOM `<input type="range">` (created with `createElement("input", { type: "range", onChange })`; React maps `onChange` to the DOM `input` event), `min`, `max`, `step`, `onChange(value: number)`, `aria-label`. `CalculatorInputs`: two fields side by side from `md`, presets from `PRESETS` as `Pressable` chips, the contribution note with the glued "ден.". `ResultBars`: two labelled bars (today `faint`, blueprint `tones.good.mark`), figures in Onest 800 at `typography.stat`, the today bar's width `today / blueprint` (min 4%). `Difference`: `tones.good.surface` box with the monthly difference, the entry-fee line and `calculator.illustrative` as a caption. `AssumptionsList`: `<details>` on web listing `ASSUMPTIONS` text; `full` adds every entry's source links to `/izvori#<id>`. `CalculatorPanel`: white panel, radius 24, Tenderko's card shadow; state in `useCalculatorStore`, initialised from `initial`; after mount, rehydrate the store and apply `resolveInputs({ url: fromUrl ? initial : null, stored })`, so a shared link is never overwritten by the visitor's own stored values (spec amendment 13.8). `CalculatorScreen`: `Page` + `SectionHead` + `CalculatorPanel` + `AssumptionsList full` (anchor `pretpostavki`) + `CopyButton` with the current params. `presmetaj.tsx`: loader `createServerLoader((request) => { language, inputs, fromUrl })`; `generateMetadata`; `DocumentTitle`.

- [ ] **Step 4: Run tests and look**

Run: `pnpm check` (PASS), then `pnpm web`: `/presmetaj?vozrast=45&plata=90000` shows 45 / 90.000 in the server HTML and keeps them after hydration even when the store holds other values; `/en/presmetaj` shows English labels and `1,247`-style grouping; the language toggle keeps `?vozrast=45&plata=90000`.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(calculator): inputs, result bars, assumptions and the /presmetaj page"
```

### Task 7: Database, schema and test harness

**Files:**
- Create: `drizzle.config.ts`, `src/db/{schema,client.server,atomic.server}.ts`, `drizzle/0000_*.sql` (generated), `src/test/{pglite,fixtures}.ts`, `src/lib/{env.server,hash}.ts`, `src/features/sample/sample.server.ts`
- Modify: `package.json` (`db:generate`, `db:migrate`, `db:studio`)
- Test: `src/db/__tests__/schema.db.test.ts`, `src/lib/__tests__/env.test.ts`

**Interfaces:**
- Produces: tables `supporters` (id serial, email text nullable, email_hmac text unique nullable, confirm_token_hash text unique, confirm_expires_at timestamptz, manage_token_hash text unique nullable, status enum `pending|confirmed|deleted`, number integer unique nullable, language text, source text, consent_version text, created_at, confirmed_at, deleted_at), sequence `supporter_number_seq`; `endorsements` (id, kind enum `organisation|person`, name, slug unique, title, website, logo_key, quote, contact_email, publish_consent_version text, status enum `pending|approved|rejected`, reason, signed_at, verified_how, verified_by, created_at, decided_at); `mps` (id text primary key, name, party, constituency, active bool); `mp_positions` (id, mp_id fk, position enum `for|against|partial|no_reply`, date, source_url, note, letter_sent_at, recorded_by, created_at; append-only history); `roadmap_items` (id, key unique, kind enum `milestone|demand`, lane enum `now|later`, order, title_mk, title_en, text_mk, text_en, status, target, progress, date, source_url, updated_at); `rate_limits` (key text primary key, count integer, reset_at timestamptz); `review_accounts`, `review_sessions` as Tenderko's `reviewers` / `reviewSessions`. `createDb(url): Db` (neon-http), `AnyDb`, `runAtomic(db, statements)` (neon-http `batch`, PGlite `transaction`); `testDb()`; `sha256(text)`, `hmac(key, text)` (Web Crypto, hex); `serverEnv(): { databaseUrl?: string; resendApiKey?: string; emailFrom: string; emailSenderIsTest: boolean; emailHmacKey: string; rateLimitSalt: string; publicOrigin?: string; viberUrl?: string; contactEmail?: string; sampleMode: boolean; production: boolean }` where `production = NODE_ENV === "production"`, `sampleMode = !production && (!databaseUrl || SAMPLE_DATA === "1")`, `emailSenderIsTest = emailFrom.includes("resend.dev")`, dev defaults `emailFrom = "Пензија 2060 <onboarding@resend.dev>"`, `emailHmacKey = "dev-email-key"`, `rateLimitSalt = "dev-salt"` (only when not production); `requireDb(): Db` throws `StatusError(503)` when `production` and any of `DATABASE_URL`, `EMAIL_HMAC_KEY`, `RATE_LIMIT_SALT` is missing; `sampleData` with fake counts (`{ supporters: 1247, lastNumber: 1247, organisations: 0, mpsFor: 0 }`), two fake approved endorsements with made-up names, roadmap items from `ROADMAP_SEED`.

- [ ] **Step 1: Write the tests**

`schema.db.test.ts`: insert two pending supporters; confirm both with `number = nextval('supporter_number_seq')`; numbers `1` and `2`; a second row with the same `email_hmac` rejects.
`env.test.ts` (unit, env stubbed): `NODE_ENV=production` without `DATABASE_URL` → `serverEnv().sampleMode === false` and `requireDb()` throws with `status 503`; `NODE_ENV=production` with `DATABASE_URL` but no `EMAIL_HMAC_KEY` → `requireDb()` throws 503; `NODE_ENV=development` without `DATABASE_URL` → `sampleMode === true` and `emailHmacKey === "dev-email-key"`; `EMAIL_FROM` unset → `emailSenderIsTest === true`.

- [ ] **Step 2: Run to verify they fail**

Run: `pnpm test --testPathPattern 'schema.db|env'`  Expected: FAIL.

- [ ] **Step 3: Implement**

Port `~/Code/tenderko/src/db/{client.server,atomic.server}.ts`, `~/Code/tenderko/src/test/pglite.ts`, `~/Code/tenderko/drizzle.config.ts`. Write `schema.ts`; add `CREATE SEQUENCE IF NOT EXISTS supporter_number_seq` to the generated migration. `fixtures.ts`: `seedSupporter`, `seedEndorsement`, `seedMp`.

- [ ] **Step 4: Run tests and check**

Run: `pnpm check`  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(db): Drizzle schema, migrations, PGlite harness, env and sample mode"
```

### Task 8: Pledge flow: API, email, confirmation page, welcome, deletion

**Files:**
- Create: `src/lib/{email.server,rateLimit.server,token.server,origin.server}.ts`, `src/features/supporters/{repository.server.ts,email.ts,utils/state.ts}`, `src/features/supporters/components/{JoinForm,CheckEmail,ConfirmScreen,WelcomeScreen,UnsubscribeScreen}.tsx`, `src/app/api/{pledge,potvrdi,odjavi}+api.ts`, `src/app/{potvrdi,dobredojde,odjavi}.tsx`, `src/app/en/{potvrdi,dobredojde,odjavi}.tsx`, `src/app/api/health+api.ts`
- Test: `src/features/supporters/__tests__/{repository.db,state,rateLimit.db}.test.ts`

**Interfaces:**
- Produces: `randomToken(): string` (32 bytes hex); `sendEmail({ to, subject, html, text }): Promise<void>` (Resend; in production without a key it throws; in development without a key it logs subject and the link path with the token replaced by `…`); `confirmationEmail(language, confirmUrl)` and `deletedEmail(language)` return `{ subject, html, text }`; the confirmation email says to keep it, because its link is also the durable way to see the number and to delete the pledge later (see `confirmPledge` below); `isSameOrigin(request)` (Tenderko's, in `origin.server.ts`); `checkRateLimit(db, key, limit, windowSeconds, now)` → `{ allowed, retryAfterSeconds }` implemented as one `INSERT … ON CONFLICT (key) DO UPDATE SET count = CASE WHEN reset_at <= now THEN 1 ELSE count + 1 END, reset_at = CASE … END RETURNING count, reset_at` (atomic), and it deletes rows with `reset_at < now − 1h` on every 50th call; `clientKey(request, salt, day)` = `hmac(salt, `${day}:${ip}`)` with `ip` from `cf-connecting-ip` only (EAS Hosting runs on Cloudflare); when the header is absent the key is `"unknown"` and the limit still applies; `rateLimitEmailKey(salt, email)` = `hmac(salt, email)` for limiting; `emailHmac(key, email)` = `hmac(EMAIL_HMAC_KEY, normalisedEmail)` for the unique `email_hmac` column.
- Repository: `createPledge(db, env, { email, language, source }, now)` → `{ outcome: "created" | "resent" | "already_confirmed"; confirmToken?: string }` (pending → a new confirm token replaces the old one and expiry resets to `now + 7 days`; confirmed → nothing; deleted rows no longer carry the email, so a re-join is `created`); simultaneous same-email pledges resolve through the unique `email_hmac` with `ON CONFLICT`; every 50th call also runs `purgeExpiredPending(db, now)` = `DELETE FROM supporters WHERE status = 'pending' AND confirm_expires_at < $now`. `confirmPledge(db, confirmToken, now)` → `{ ok: true; number: number; manageToken: string; alreadyConfirmed: boolean } | { ok: false; reason: "invalid" | "expired" }`: first `UPDATE supporters SET status='confirmed', number = nextval('supporter_number_seq'), manage_token_hash = $hash, confirmed_at = $now WHERE confirm_token_hash = $t AND status = 'pending' AND confirm_expires_at > $now RETURNING number`; when nothing updates, read by `confirm_token_hash`: a confirmed row → issue a **fresh** manage token (`UPDATE … SET manage_token_hash = $newHash WHERE id = …`) and return it with `alreadyConfirmed: true` and the existing number, so the emailed link stays the durable entry to "see my number / delete"; a pending row past expiry → `expired`; nothing → `invalid`. `confirm_token_hash` is kept after confirmation; the expiry applies only while pending; `supporterByManageToken(db, m)`; `deleteByManageToken(db, m)` (sets `email`, `email_hmac`, `manage_token_hash` to null, `status = "deleted"`, `deleted_at`; keeps `number`); `confirmedCount(db)`; `lastAssignedNumber(db)` (`max(number)`, 0 when none); `pledgeOutcomeMessage(outcome, language)` identical for every outcome.

- [ ] **Step 1: Write the tests**

`repository.db.test.ts` (PGlite):
```ts
test("create → confirm assigns consecutive numbers and counts only confirmed", async () => {
  const a = await createPledge(db, { email: "A@Example.com", language: "mk", source: "/" }, now);
  const b = await createPledge(db, { email: "b@example.com", language: "en", source: "/" }, now);
  expect(await confirmedCount(db)).toBe(0); expect(await lastAssignedNumber(db)).toBe(0);
  expect(await confirmPledge(db, must(b.confirmToken), now)).toMatchObject({ ok: true, number: 1, alreadyConfirmed: false });
  expect(await confirmPledge(db, must(a.confirmToken), now)).toMatchObject({ ok: true, number: 2 });
  expect(await confirmedCount(db)).toBe(2); expect(await lastAssignedNumber(db)).toBe(2);
});
test("re-pledging: pending resends with a new token and kills the old one; confirmed sends nothing", async () => {
  const first = await createPledge(db, { email: "a@example.com", language: "mk", source: "/" }, now);
  const second = await createPledge(db, { email: "a@example.com", language: "mk", source: "/" }, now);
  expect(second.outcome).toBe("resent"); expect(second.confirmToken).not.toBe(first.confirmToken);
  expect(await confirmPledge(db, must(first.confirmToken), now)).toEqual({ ok: false, reason: "invalid" });
  expect(await confirmPledge(db, must(second.confirmToken), now)).toMatchObject({ ok: true, number: 1 });
  expect((await createPledge(db, { email: "A@example.com", language: "mk", source: "/" }, now)).outcome).toBe("already_confirmed");
  expect(await rowCount(db)).toBe(1);
});
test("simultaneous pledges for one email create one row", async () => {
  const results = await Promise.all([1, 2, 3].map(() => createPledge(db, { email: "x@example.com", language: "mk", source: "/" }, now)));
  expect(await rowCount(db)).toBe(1); expect(results.filter(r => r.outcome === "created")).toHaveLength(1);
});
test("confirming twice is idempotent and re-issues a working manage token; expired and unknown tokens are rejected", async () => {
  const p = await createPledge(db, { email: "a@example.com", language: "mk", source: "/" }, now);
  const first = await confirmPledge(db, must(p.confirmToken), now);
  const again = await confirmPledge(db, must(p.confirmToken), now);
  expect(again).toMatchObject({ ok: true, number: 1, alreadyConfirmed: true });
  if (!first.ok || !again.ok) throw new Error();
  expect(again.manageToken).not.toBe(""); expect(again.manageToken).not.toBe(first.manageToken);
  expect(await supporterByManageToken(db, again.manageToken)).toMatchObject({ number: 1 });
  expect(await supporterByManageToken(db, first.manageToken)).toBeNull();
  expect(first).toMatchObject({ alreadyConfirmed: false });
  const q = await createPledge(db, { email: "late@example.com", language: "mk", source: "/" }, now);
  expect(await confirmPledge(db, must(q.confirmToken), new Date(now.getTime() + 8 * 86400e3))).toEqual({ ok: false, reason: "expired" });
  expect(await confirmPledge(db, "deadbeef".repeat(8), now)).toEqual({ ok: false, reason: "invalid" });
});
test("deletion retires the number, lowers the count, invalidates the manage token, and allows a fresh join", async () => {
  const p = await createPledge(db, { email: "a@example.com", language: "mk", source: "/" }, now);
  const c = await confirmPledge(db, must(p.confirmToken), now); if (!c.ok) throw new Error();
  await deleteByManageToken(db, c.manageToken);
  expect(await confirmedCount(db)).toBe(0); expect(await lastAssignedNumber(db)).toBe(1);
  expect(await supporterByManageToken(db, c.manageToken)).toBeNull();
  const again = await createPledge(db, { email: "a@example.com", language: "mk", source: "/" }, now);
  expect(again.outcome).toBe("created");
  expect(await confirmPledge(db, must(again.confirmToken), now)).toMatchObject({ ok: true, number: 2 });
});
test("two confirmations racing get distinct numbers", async () => {
  const [a, b] = await Promise.all([createPledge(db, { email: "a@example.com", language: "mk", source: "/" }, now), createPledge(db, { email: "b@example.com", language: "mk", source: "/" }, now)]);
  const results = await Promise.all([confirmPledge(db, must(a.confirmToken), now), confirmPledge(db, must(b.confirmToken), now)]);
  expect(new Set(results.map(r => (r.ok ? r.number : -1)))).toEqual(new Set([1, 2]));
  expect(await confirmedCount(db)).toBe(2);
});
test("expired pending rows are purged, confirmed rows are not", async () => {
  await createPledge(db, { email: "old@example.com", language: "mk", source: "/" }, now);
  const c = await createPledge(db, { email: "keep@example.com", language: "mk", source: "/" }, now);
  await confirmPledge(db, must(c.confirmToken), now);
  await purgeExpiredPending(db, new Date(now.getTime() + 8 * 86400e3));
  expect(await rowCount(db)).toBe(1); expect(await confirmedCount(db)).toBe(1);
});
```
(`createPledge` and `confirmPledge` in these tests take the dev `env` from `serverEnv()`; the `env` argument is omitted above for brevity.) `state.test.ts`: `pledgeOutcomeMessage("already_confirmed", "mk") === pledgeOutcomeMessage("created", "mk")`.
`rateLimit.db.test.ts`: limit 3 per 60 s: three allowed, the fourth not with `retryAfterSeconds` in `(0, 60]`; after 61 s allowed again; ten simultaneous calls at limit 3 → exactly 3 allowed; `clientKey` differs between two days for the same ip; `emailKey(salt, "a@x")` ≠ `sha256("a@x")`.

- [ ] **Step 2: Run to verify they fail**

Run: `pnpm test --testPathPattern supporters`  Expected: FAIL.

- [ ] **Step 3: Implement**

`POST /api/pledge`: `isSameOrigin(request)` else 403; `requireDb()`; in production without `RESEND_API_KEY` → 503; parse `{ email, language, source, website }`; non-empty `website` → 200 generic (honeypot); validate email; `checkRateLimit` per client (10 per hour) and per `rateLimitEmailKey` (3 per day) → 429 with `Retry-After` via `setResponseHeaders`; `createPledge`; for `created`/`resent` send `confirmationEmail(language, `${origin}/potvrdi?t=${token}`)`; always `Response.json({ ok: true, message })`. `potvrdi.tsx` (GET renders only; `no-store` via `pageHeaders`): loader reads `t`, returns `{ language, tokenPresent }`; `ConfirmScreen` shows one button `join.confirmButton` that POSTs `{ t }` to `/api/potvrdi`. `POST /api/potvrdi`: `isSameOrigin` else 403; `confirmPledge` → `Response.json({ ok: true, redirect: "/dobredojde?m=<manageToken>" })` (or `/en/...` by the row's language) for both first and repeated confirmations, or `{ ok: false, reason }`; the screen navigates on success and shows `join.expired` / `join.invalid` with a join form otherwise. `dobredojde.tsx`: loader reads `m`, `supporterByManageToken`; `WelcomeScreen` per the mock (`BrandNumber` 96/72 px teal, the four next steps, the number-card download from Task 15); states: confirmed → the number; unknown or deleted token → `join.invalid`. `odjavi.tsx` + `POST /api/odjavi`: a page with one confirm button posting `{ m }`; the route checks `isSameOrigin`, deletes and sends `deletedEmail`; `UnsubscribeScreen` shows `join.deleted`; without `m` the page explains that the link in the confirmation email leads here, and that an unconfirmed pledge expires by itself after 7 days. `/api/health`: `{ ok: true, db: boolean }`. `JoinForm` (used by Task 9): email, honeypot `website`, `join.cta`, `join.viber` when `viberUrl` is set, trust line with the next number (`lastNumber + 1`), `join.previewNotice` when `emailSenderIsTest`, `join.unavailable` instead of the form when the loader says email is unavailable; disabled until `useHydrated()`.

- [ ] **Step 4: Run tests and try the flow**

Run: `pnpm check` (PASS). With `DATABASE_URL` pointing at a Neon dev branch and no `RESEND_API_KEY`: `pnpm web`; `curl -X POST localhost:8081/api/pledge -H 'content-type: application/json' -H 'origin: http://localhost:8081' -d '{"email":"you@example.com","language":"mk","source":"/"}'`; the console shows the confirm path with `t=…`; `curl -s localhost:8081/potvrdi?t=<token> | grep -c 'join-confirm'` → the page renders a button and `select status from supporters` is still `pending`; press the button in the browser → `/dobredojde?m=…` shows `#1`; open the same `/potvrdi` link again and press → a new `m`, still `#1`, and the old `m` now shows `join.invalid`; a 4th POST for the same address within a day → `429`; 11 quick POSTs with different addresses → the 11th is `429`; a POST without an `origin` header → `403`; `curl -sI localhost:8081/dobredojde?m=x | grep -i cache-control` → `no-store` (run this against `npx expo serve`, where `pageHeaders` applies).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(join): double opt-in pledge with a POST confirmation page, numbered supporters, welcome and deletion"
```

### Task 9: Home page

**Files:**
- Create: `src/features/home/components/{HomeScreen,Hero,GhostYear,Kicker,DataStrip,StepsGrid,StepCard,DemandLists,AlliesTiles,FounderBand}.tsx`, `src/features/home/utils/counts.ts`, `src/features/roadmap/repository.server.ts` (`demands(db)`, `milestones(db)`), `src/features/allies/repository.server.ts` (`approvedCount(db, kind)`), `src/features/mps/repository.server.ts` (`mpTally(db): Promise<{ for: number; total: number }>`; Task 13 adds the rest)
- Modify: `src/app/index.tsx`, create `src/app/en/index.tsx`
- Test: `src/features/home/__tests__/counts.test.ts`

**Interfaces:**
- Produces: `supporterLabel(count: number, language: Language): { value: string; label: string }` → below 100: `{ value: "N од првите 100", label: "поддржувачи" }` (`"N of the first 100"`, `"supporters"`), from 100: `{ value: "1.247", label: "поддржувачи" }`; `nextNumber(lastAssigned: number) = lastAssigned + 1`; `HomeCounts = { supporters: number; lastNumber: number; organisations: number; mpsFor: number; mpsTotal: 120 }`; `homeLoader` returns `{ language, counts, demands, inputs, fromUrl, isSample, emailAvailable, emailSenderIsTest, viberUrl }`.

- [ ] **Step 1: Write the counts test**

`supporterLabel(0, "mk")` → `{ value: "0 од првите 100", label: "поддржувачи" }`; `supporterLabel(99, "en").value` → `"99 of the first 100"`; `supporterLabel(100, "mk")` → `{ value: "100", label: "поддржувачи" }`; `supporterLabel(1247, "mk").value` → `"1.247"`; `nextNumber(0)` → `1`; `nextNumber(2)` after one deletion of two → `3` (the caller passes `lastAssignedNumber`, never the count).

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm test --testPathPattern counts`  Expected: FAIL.

- [ ] **Step 3: Build the screen**

Follow `home-v4.html` for order and copy: `Kicker` (copper chip with dot, `home.kicker` with the ENER date from the `ener-2026-11-22` source), `Hero` (two columns from `lg`: left `Kicker`, the headline as two `Text`s: `home.headlineSentence` with the highlighter span (bare RN `Text` with `_web` gradient background animating `background-size` from 0 to 100% after 500 ms; no animation under `useReducedMotion()`) and `home.headlineDisplay` ("Не во 2060." with "Не во" in Onest and "2060." in `BrandNumber` teal at `heroDisplay`), `home.lead`; right `CalculatorPanel compact fromUrl` with `JoinForm` as children), `GhostYear` (absolute, `aria-hidden`, `BrandNumber` ghost 400/280/180 px by breakpoint, top right, clipped by a wrapper with `overflow: hidden`), `Rise` with 120 ms stagger on the three hero blocks, `DataStrip` (dot; data dates = latest `checkedOn` of `mapas-*`, `piom-*`, `dzr-*`; supporters via `supporterLabel`; organisations; "N од 120"; `home.sampleData` caption when `isSample`), `StepsGrid` of ten `StepCard`s (number badge oxblood, step 10 dashed teal, `Chip` "Направено"/"Уште не", one-line fact, mono source line, link to `/recept/[n]`) with `SectionHead` and the `9/10` `BrandNumber` aside, `DemandLists` (two cards, copper and teal top borders, each row with its status `Chip`), `AlliesTiles` (supporters via `supporterLabel`; organisations "10 места" until `approvedCount ≥ 1` then the count; MPs "N од 120"), `FounderBand` (`Band` with `home.founder.*`, button to `/za-nas#osnovachka`). `index.tsx`: `createServerLoader` reading counts (`confirmedCount`, `lastAssignedNumber`, `approvedCount`, `mpTally`) or `sampleData`, demands, calculator inputs from params; `generateMetadata` with `/share/og.png`; `DocumentTitle`.

- [ ] **Step 4: Run and look**

Run: `pnpm check` (PASS), `pnpm web`, open `/` and `/en`, resize to 390px. Expected: order and spacing match the mock (hero 64 top on desktop, 48 between lead and panel, 96 between sections), the ghost number sits top right and shrinks on the phone width, the entrance plays once, every chip has text, the join form posts and shows `join.checkEmail`, and with `SAMPLE_DATA=1` and `sampleData.supporters` temporarily 42 the strip shows "42 од првите 100" (revert afterwards).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(home): calculator-first hero, the ten steps, Сега/Потоа, allies tiles and the founder band"
```

### Task 10: Recipe pages and real 404s

**Files:**
- Create: `src/features/recipe/components/{RecipeScreen,StepScreen,StepNav,FactsTable,InsteadBox,PersonalCost,ShareRow}.tsx`, `src/features/recipe/utils/cost.ts`, `src/lib/notFoundHtml.ts`, `src/app/+middleware.ts`, `src/app/recept/index.tsx`, `src/app/recept/[n].tsx`, `src/app/en/recept/index.tsx`, `src/app/en/recept/[n].tsx`
- Test: `src/features/recipe/__tests__/cost.test.ts`, `src/lib/__tests__/notFound.test.ts`

**Interfaces:**
- Produces: `personalCost(step: Step, comparison: Comparison): number | null`; `isStepPath(pathname): { ok: true; n: number; language: Language } | { ok: false; language: Language }`; `notFoundHtml(language): string` (self-contained HTML, inline CSS in theme colours, no scripts, `notFound.title`, link home).

- [ ] **Step 1: Write the tests**

`cost.test.ts`: `personalCost(must(stepByNumber(3)), compare(DEFAULT_INPUTS))` equals `compare(DEFAULT_INPUTS).entryFeeCost`; step 1 → `null`; steps 4 and 5 → the same `allocationCost`.
`notFound.test.ts`: `isStepPath("/recept/3")` → `{ ok: true, n: 3, language: "mk" }`; `"/en/recept/10"` → `{ ok: true, n: 10, language: "en" }`; `"/recept/0"`, `"/recept/11"`, `"/recept/abc"`, `"/en/recept/11"` → `ok: false` with the right language; `notFoundHtml("en")` contains `<html lang="en"` and no `<script`.

- [ ] **Step 2: Run to verify they fail**

Run: `pnpm test --testPathPattern 'recipe|notFound'`  Expected: FAIL.

- [ ] **Step 3: Implement**

`+middleware.ts`: `unstable_settings.matcher = { methods: ["GET", "HEAD"], patterns: ["/recept/[n]", "/en/recept/[n]"] }`; skip `/_expo/`; when `isStepPath` is not ok return the 404 `Response` with `notFoundHtml(language)`, `Content-Type: text/html; charset=utf-8`, `Cache-Control: no-store`. `[n].tsx`: loader `createServerLoader((request, params) => …)` returning `{ language, n, inputs, fromUrl }` or throwing `new StatusError(404)`; `generateMetadata` with the step title and `/share/step-N.png` (`-en` for English); `DocumentTitle`; `StepScreen` per `inner-pages.html`: crumb, `StepNav`, title, definition, two columns from `lg`: `FactsTable` (rows with value and mono source line linking `/izvori#id`) and the "why" card; `PersonalCost` (store inputs → `compare` → `personalCost`; hidden when `null`; link to `/presmetaj`), `InsteadBox` (teal surface: rule, countries, draft-status `Chip` mapped `none→bad`, `draft|partial→mid`, `here→good`, note, sources); `ShareRow` (step card preview, `CopyButton`, two PNG download links; Task 15 produces the files). `recept/index.tsx`: `RecipeScreen` = `SectionHead` + `StepsGrid`.

- [ ] **Step 4: Run tests and verify the 404**

Run: `pnpm check` (PASS); `pnpm export:web && npx expo serve` then `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8081/recept/11` → `404`; `curl -s http://localhost:8081/en/recept/11 | grep -c 'lang="en"'` → `1`; `/recept/3` → `200`.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(recipe): one page per step with facts, personal cost, the instead rule and real 404s"
```

### Task 11: Roadmap page `/patot`

**Files:**
- Create: `src/features/roadmap/{types.ts,utils/tone.ts}`, `src/features/roadmap/components/{PathScreen,Lanes,Milestone,LawCards}.tsx`, `scripts/roadmap-seed.ts`, `src/app/patot.tsx`, `src/app/en/patot.tsx`
- Modify: `src/features/roadmap/repository.server.ts` (`upsertSeed(db, items)`, `setStatus(db, key, patch)`), `package.json` (`"roadmap:seed": "tsx --env-file-if-exists=.env.local scripts/roadmap-seed.ts"`)
- Test: `src/features/roadmap/__tests__/{tone,repository.db}.test.ts`

**Interfaces:**
- Produces: `MilestoneStatus = "done" | "current" | "next" | "later"`, `DemandStatus = "none" | "draft" | "partial" | "here" | "proposal"`, `RoadmapItem`; `statusTone(kind, status): Tone` (`none→bad`, `draft|partial|current→mid`, `here|done→good`, `proposal|next|later→neutral`); `statusLabel(kind, status, language)`; `upsertSeed` idempotent by `key`, never overwriting `status`, `progress`, `date` or `updated_at` of an existing row; `statusesFor(kind): string[]`.

- [ ] **Step 1: Write the tests**

`tone.test.ts`: the mapping above for every status. `repository.db.test.ts`: `upsertSeed(ROADMAP_SEED)` twice → 21 rows; `setStatus(db, "milestone-2", { status: "done", progress: 1000 })` then `upsertSeed` again keeps `done` and `1000`.

- [ ] **Step 2: Run to verify they fail**

Run: `pnpm test --testPathPattern roadmap`  Expected: FAIL.

- [ ] **Step 3: Implement**

`PathScreen` per `inner-pages.html`: `SectionHead`, two `Lanes` of `Milestone` rows (done = teal filled with check, current = copper ring, others grey; title, text, progress bar when `target` and `progress` exist, mono date), `LawCards` from `LAW_STEPS`, the law caveat caption, "what you can do now" linking `/pratenici` and the join form. Loader: `milestones(db)` and `demands(db)` or `sampleData`; `DocumentTitle`. `scripts/roadmap-seed.ts` calls `upsertSeed(createDb(url), ROADMAP_SEED)` and prints `${n} items`.

- [ ] **Step 4: Run tests, seed, look**

Run: `pnpm check` (PASS); `pnpm roadmap:seed` → `21 items`; open `/patot` and `/en/patot`.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(path): milestones and demands from the database, the Article 71 cards and the seed script"
```

### Task 12: Allies page `/sojuznici` and endorsement submissions

**Files:**
- Create: `src/features/allies/components/{AlliesScreen,Agreement,OrgWall,ExpertList,SignForm}.tsx`, `src/features/allies/utils/slug.ts`, `src/app/api/endorse+api.ts`, `src/app/sojuznici.tsx`, `src/app/en/sojuznici.tsx`
- Modify: `src/features/allies/repository.server.ts` (`createEndorsement`, `approvedEndorsements(db, kind)`, `pendingEndorsements(db)`, `decideEndorsement(db, { id, decision, reviewer, reason?, verifiedHow? })`)
- Test: `src/features/allies/__tests__/{slug,repository.db}.test.ts`

**Interfaces:**
- Produces: `slugify(name)` (Cyrillic transliterated per Tenderko's `companySlug`, lower-case, hyphens; the repository adds `-2`, `-3` on collision); `EndorsementInput = { kind; name; title?; website?; quote?; contactEmail; publishConsentVersion: string; language }` (the form requires the consent checkbox for `AGREEMENT_CONSENT`); `decideEndorsement`: `approved` requires `verifiedHow` (free text: "official email 2026-12-03", "public statement <url>"); `rejected` requires `reason` from `REJECT_REASONS = ["party", "unverified", "duplicate", "other"]`; an organisation whose name matches `/партија|party|сојуз на партии/i` can only be `rejected` with reason `party` (checked in the repository, which has the row).

- [ ] **Step 1: Write the tests**

`slug.test.ts`: `slugify("Финанс Тинк")` → `"finans-tink"`, `slugify("Здружение „Пензионери 2060“")` → `"zdruzhenie-penzioneri-2060"`. `repository.db.test.ts`: two pending with the same name → `x`, `x-2`; `approvedEndorsements` empty until approved with `verifiedHow`; approving without `verifiedHow` throws; rejecting without a reason throws; approving a row named "Партија за пензионери" throws and rejecting it with reason `party` works; `createEndorsement` without `publishConsentVersion` throws.

- [ ] **Step 2: Run to verify they fail**

Run: `pnpm test --testPathPattern allies`  Expected: FAIL.

- [ ] **Step 3: Implement**

`AlliesScreen` per the mock: `Agreement` (five sentences, the note, two buttons opening `SignForm` with `kind`), `OrgWall` (approved organisations; dashed slots to 10), `ExpertList`, the verification policy caption. `SignForm`: fields per `EndorsementInput`, consent checkbox, honeypot, posts to `/api/endorse`; success `allies.submitted`. `POST /api/endorse`: `isSameOrigin` else 403, `requireDb()`, honeypot, rate limit (5 per hour per client), validation, `createEndorsement` → pending; `Response.json({ ok: true })`. Loader: approved lists or `sampleData`; `DocumentTitle`.

- [ ] **Step 4: Run and look**

Run: `pnpm check` (PASS); `/sojuznici` shows ten dashed slots, the agreement, and the form submits only with the consent box ticked.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(allies): the agreement, the organisation wall, named experts and endorsement submissions"
```

### Task 13: MPs page `/pratenici`, import and CSV

**Files:**
- Create: `data/mps.csv`, `data/mps.sources.md`, `scripts/mps-import.ts`, `src/features/mps/utils/{tally,parties,csvParse}.ts`, `src/features/mps/components/{MpsScreen,Tally,PartyFilter,MpTable,AskYourMp}.tsx`, `src/lib/csv.ts`, `src/app/api/csv/pratenici+api.ts`, `src/app/pratenici.tsx`, `src/app/en/pratenici.tsx`
- Modify: `src/features/mps/repository.server.ts` (`upsertMps(db, rows)`, `mpsWithLatestPosition(db)`, `setPosition(db, input)`, `recordLetter(db, mpIds, date)`), `package.json` (`"mps:import": "tsx --env-file-if-exists=.env.local scripts/mps-import.ts data/mps.csv"`)
- Test: `src/features/mps/__tests__/{tally,import,positions.db}.test.ts`, `src/lib/__tests__/csv.test.ts`

**Interfaces:**
- Produces: `MpRow = { id; name; party; constituency; position: Position; date?; sourceUrl?; letterSentAt? }`, `Position = "for" | "against" | "partial" | "no_reply"`; `tally(rows): { for: number; against: number; partial: number; noReply: number; total: number }` (four categories, never merged); `parties(rows)` sorted with `localeCompare("mk")`; `parseMpsCsv(text)` (columns `id,name,party,constituency`, BOM tolerated, no comment lines; provenance lives in `data/mps.sources.md`); `toCsv(rows, columns)` with BOM and formula neutralisation (port `~/Code/tenderko/src/lib/csv.ts`); `setPosition(db, { mpId, position, date, sourceUrl?, note?, recordedBy })` appends a row and requires `sourceUrl` for every position except `no_reply`; `mpsWithLatestPosition` picks the newest row per MP.

- [ ] **Step 1: Write the tests**

`tally.test.ts`: `tally([for, partial, no_reply, no_reply])` → `{ for: 1, against: 0, partial: 1, noReply: 2, total: 4 }`; `parties` sorts `["СДСМ", "ВЛЕН", "ВМРО-ДПМНЕ"]` → `["ВЛЕН", "ВМРО-ДПМНЕ", "СДСМ"]`. `import.test.ts`: a 3-row fixture with a BOM parses to 3 rows with trimmed fields. `positions.db.test.ts`: `setPosition` with `for` and no `sourceUrl` throws; two positions for one MP → `mpsWithLatestPosition` returns the newer and both rows remain. `csv.test.ts`: port Tenderko's.

- [ ] **Step 2: Run to verify they fail**

Run: `pnpm test --testPathPattern 'mps|csv'`  Expected: FAIL.

- [ ] **Step 3: Implement and compile the data**

`data/mps.csv`: the 120 MPs of the 2024–2028 Assembly compiled by hand from `https://www.sobranie.mk` and cross-checked against `https://pratenici.mk`; `id` = the sobranie profile id or a slug of the name; `data/mps.sources.md` records the URLs and the date checked. `MpsScreen` per the mock with **four** tally tiles (for teal, against oxblood, partial copper, no reply ink), `PartyFilter` (`?partija=`), `MpTable` (position `Chip`: `for→good`, `against→bad`, `partial→mid`, `no_reply→neutral`; date and source mono; constituency hidden on phones), `AskYourMp` (`MP_LETTER` with `CopyButton`, link to pratenici.mk contact offices), `DownloadLink` to `/api/csv/pratenici?partija=`; `DocumentTitle`. Loader: rows or sample rows with fake names.

- [ ] **Step 4: Run, import, look**

Run: `pnpm check` (PASS); `pnpm mps:import` → `120 rows`; `/pratenici?partija=ВЛЕН`; `curl -s localhost:8081/api/csv/pratenici | head -c 3 | xxd` → `efbbbf`.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(mps): the 120 MPs with sourced positions, four-way tally, party filter, letter and CSV"
```

### Task 14: About, privacy, sources and the footer

**Files:**
- Create: `src/features/about/components/{AboutScreen,PrivacyScreen,Changelog,FundingCard,FounderCard}.tsx`, `src/features/sources/components/SourcesScreen.tsx`, `src/features/sources/utils/usage.ts`, `src/lib/contact.ts`, `src/app/{za-nas,privatnost,izvori}.tsx`, `src/app/en/{za-nas,privatnost,izvori}.tsx`, `src/hooks/useScrollToHash.ts`
- Modify: `src/components/layout/SiteFooter.tsx` (links `/presmetaj#pretpostavki`, `/izvori`, `/za-nas#finansii`, `/za-nas#greska`, `/privatnost`), `src/components/layout/Page.tsx` (`useScrollToHash`)
- Test: `src/features/sources/__tests__/usage.test.ts`

**Interfaces:**
- Produces: `sourceUsage(id): { href: string; label: LocalizedText }[]` computed from `STEPS`, `ASSUMPTIONS` and `PRESETS`; every source in `SOURCES` is cited at least once.

- [ ] **Step 1: Write the test**

`sourceUsage("mapas-ar-2024")` includes `/recept/3`; `sourceUsage("spec-glide-path")` includes `/presmetaj#pretpostavki`; `expect(SOURCES.filter(s => sourceUsage(s.id).length === 0)).toEqual([])`.

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm test --testPathPattern usage`  Expected: FAIL.

- [ ] **Step 3: Implement**

`AboutScreen` per the mock (h1 "За нас. Засега, за мене.", lead with "програмер што работи во Скопје", `FundingCard` "0 денари" and the publish-before-spend promise, the email card, `Changelog`, `FounderCard` in slate with `mailto:` to `CONTACT_EMAIL` and anchor `osnovachka`, licence card linking the repository, "found a mistake" card with anchor `greska`). `PrivacyScreen` states, in this order: what is stored about a supporter (email, an HMAC of it, consent version, language, source page, timestamps, the supporter number, token hashes); where it lives (the database at Neon, Frankfurt; the email provider Resend receives the address to deliver the two emails); rate-limit keys (HMACs of the IP or the address with a daily salt, kept up to a day); retention (pending pledges are deleted after 7 days; confirmed until deletion; after deletion only the number remains, as a retired number; review sessions 30 days); what deletion removes; no analytics, no third-party scripts, self-hosted fonts; deletion via the link in the confirmation email, which stays valid. `SourcesScreen`: every source with anchor `id`, title, publisher, URL, checked date, "used on" links. `useScrollToHash` ported from Tenderko. All three pages: `DocumentTitle`.

- [ ] **Step 4: Run and look**

Run: `pnpm check` (PASS); `/za-nas#greska`, `/izvori#mapas-ar-2024`, `/en/privatnost`.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(about): about, privacy and sources pages with the mistakes log"
```

### Task 15: Share images, OG wiring, sitemap and robots

**Files:**
- Create: `scripts/share/{cards.tsx,render.ts}`, `public/share/{og.png,og-en.png,step-1.png … step-10.png,step-1-en.png … step-10-en.png,number-bg.png}` (generated, committed), `src/features/supporters/utils/numberCard.ts`, `src/app/sitemap.xml+api.ts`, `src/app/robots.txt+api.ts`, `src/lib/sitemap.ts`
- Modify: every page's `generateMetadata` to pass its image; `WelcomeScreen` (download the number card); `package.json` (`"share:render": "tsx scripts/share/render.ts"`)
- Test: `src/lib/__tests__/sitemap.test.ts`

**Interfaces:**
- Produces: `sitemapXml(origin: string): string` listing `/`, `/presmetaj`, `/recept`, `/recept/1..10`, `/patot`, `/sojuznici`, `/pratenici`, `/za-nas`, `/izvori`, `/privatnost` (19 paths) in both languages = 38 `<url>` entries, each with `xhtml:link rel="alternate" hreflang` pairs; `drawNumberCard(canvas, number, language): Promise<void>` (1080×1080, `#1.248` in Unbounded over `/share/number-bg.png`); `robots.txt` disallowing `/pregled`, `/potvrdi`, `/dobredojde`, `/odjavi`, `/api/`.

- [ ] **Step 1: Write the sitemap test**

`sitemapXml("https://penzija2060.expo.app")` contains `<loc>https://penzija2060.expo.app/recept/3</loc>` and `<loc>https://penzija2060.expo.app/en/recept/3</loc>`, has exactly 38 `<url>` elements, and no `/pregled`.

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm test --testPathPattern sitemap`  Expected: FAIL.

- [ ] **Step 3: Implement**

Plan decision: pre-rendered PNGs under `public/share/` replace the spec's `/api/og/[key]` route (EAS Hosting cannot run satori/resvg at request time; the cards change only with the content). `scripts/share/cards.tsx`: satori layouts in plain style objects using the theme's token values and the self-hosted font files: the default OG per language (1200×630), one per step per language (1200×630: chip text, oxblood number, title, one-line fact, `penzija2060.expo.app`), the number-card background (1080×1080). `render.ts` renders with `@resvg/resvg-js`, skipping unchanged files by content hash. `generateMetadata` images as absolute URLs: `${origin}/share/step-3.png` with `origin` from `expo-server`'s `origin()` when available, else `PUBLIC_ORIGIN`. `numberCard.ts` runs only in the browser. `sitemap.xml+api.ts` and `robots.txt+api.ts` set `Content-Type` and `Cache-Control: public, max-age=3600`.

- [ ] **Step 4: Render and check**

Run: `pnpm share:render` → 23 PNGs; `pnpm check` (PASS); `curl -s localhost:8081/sitemap.xml | grep -c '<url>'` → `38`; the `og:image` tag on `/recept/3` points at `/share/step-3.png`.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(share): pre-rendered step and OG cards, the supporter number card, sitemap and robots"
```

### Task 16: Review page `/pregled`

**Files:**
- Create: `src/features/review/{session.server.ts,utils/password.ts,utils/rules.ts,actions.server.ts}`, `src/features/review/components/{LoginScreen,ReviewScreen,PendingEndorsements,RoadmapEditor,MpPositions,Counts,Field}.tsx`, `src/features/review/useReviewAction.ts`, `scripts/reviewers.ts`, `src/app/pregled/index.tsx`, `src/app/api/review+api.ts`
- Modify: `package.json` (`"reviewers": "tsx --env-file-if-exists=.env.local scripts/reviewers.ts"`)
- Test: `src/features/review/__tests__/{rules,session.db,api.db}.test.ts`

**Interfaces:**
- Produces: `ReviewAction` = `{ action: "login"; email; password } | { action: "logout" } | { action: "decideEndorsement"; id; decision; reason?; verifiedHow? } | { action: "setRoadmap"; key; status; progress?; date? } | { action: "setMpPosition"; mpId; position; date; sourceUrl?; note? } | { action: "recordLetter"; mpIds: string[]; date }`; `parseAction(body: unknown): ReviewAction | null` (pure shape validation: required fields, enum values, ISO dates); repository-level rules live in the repositories (Tasks 11–13) and throw `RuleError(code)`; `POST /api/review` handles `login` and `logout` before the session check (as `~/Code/tenderko/src/app/api/review+api.ts`), everything else requires `isSameOrigin(request)` and a live session, maps `RuleError` to `400 { error: code }`; cookie `p2060_review`: `HttpOnly; SameSite=Lax; Path=/; Max-Age=30 days; Secure` on https; `logout` clears it and deletes the session row; sessions are random 32-byte tokens stored as SHA-256 (no cookie secret needed); five wrong passwords lock the account for 15 minutes; CLI `pnpm reviewers add <email> <name…> | reset | disable | list`.

- [ ] **Step 1: Write the tests**

`rules.test.ts`: `parseAction` accepts each action shape and rejects a missing `reason`-less `rejected`, a bad enum, a non-ISO date, and an unknown action. `session.db.test.ts`: port Tenderko's (login ok, wrong password, five failures lock 15 min, disabled account, expired session rejected). `api.db.test.ts` (calls `handleReview(db, request)` with constructed `Request`s against PGlite; the route file is `export const POST = (request: Request) => handleReview(requireDb(), request)` so tests never touch neon-http): no `Origin` → 403; wrong origin → 403; no cookie → 401; after `login` the cookie works for `setRoadmap`; `logout` then the same cookie → 401; an expired session → 401.

- [ ] **Step 2: Run to verify they fail**

Run: `pnpm test --testPathPattern review`  Expected: FAIL.

- [ ] **Step 3: Implement**

Port `~/Code/tenderko/src/features/review/{session.server.ts,utils/password.ts,useReviewAction.ts}` and `~/Code/tenderko/scraper/review/reviewers.ts` → `scripts/reviewers.ts`. `pregled/index.tsx`: loader reads the session; without one renders `LoginScreen`; with one, `ReviewScreen` with `Counts` (confirmed, pending, deleted; approved organisations; MPs for), `PendingEndorsements` (approve with a `verifiedHow` field, reject with a reason), `RoadmapEditor` (status select from `statusesFor(kind)`, progress, date), `MpPositions` (search, position, date, source URL required except for no reply, note; "letter sent to all on date"). Fields disabled until hydrated. Metadata `robots noindex`; `no-store` via `pageHeaders`; `DocumentTitle`. Every repository write the review page triggers requires the session's reviewer name as `recordedBy` / `verifiedBy` / `decidedBy`.

- [ ] **Step 4: Run and try**

Run: `pnpm check` (PASS); `pnpm reviewers add you@example.com Уредник` prints a one-time password; log in at `/pregled`, approve a pending endorsement with "official email 2026-12-03", see it on `/sojuznici`; log out; the old cookie no longer works.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(review): private review page with login, endorsements, roadmap statuses and MP positions"
```

### Task 17: The English route tree and language QA

**Files:**
- Create: any missing `src/app/en/**` twin (every page from the spec's route table except `/pregled` and API routes)
- Test: `src/app/__tests__/routes.test.ts`

- [ ] **Step 1: Write the routes test**

With `node:fs`, list every `*.tsx` under `src/app` excluding `_layout.tsx`, `+*.tsx`, `pregled/**`, `api/**`, `en/**`; assert the same relative path exists under `src/app/en/` and that the twin re-exports exactly the names the source exports among `default`, `loader`, `generateMetadata`.

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm test --testPathPattern routes`  Expected: FAIL for any missing twin.

- [ ] **Step 3: Create the missing twins and fix English copy**

Walk every `/en/...` page in the browser: no Macedonian strings, `lang="en"` (or the documented fallback), `1,247` grouping, the toggle returning to the exact Macedonian counterpart with query and hash intact.

- [ ] **Step 4: Run tests**

Run: `pnpm check`  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(i18n): complete the English route tree"
```

### Task 18: Accessibility and the not-found screen

**Files:**
- Create: `src/theme/__tests__/contrast.test.ts`
- Modify: `Hero`, `GhostYear`, `NumberField`, `StepNav` (`aria-current`), `+not-found.tsx` (`notFound.*`, both languages)

- [ ] **Step 1: Write the contrast test**

Implement `contrastRatio(fg, bg)` (WCAG relative luminance) in the test and assert ≥ 4.5 for: body `#44494F` on card; muted `#565B62` on card and on background; each tone's `ink` on its `surface`; `onPrimary` and `onPrimaryMuted` on `primary`; `#13664E` on `#F4F4F2`.

- [ ] **Step 2: Run the test**

Run: `pnpm test --testPathPattern contrast`. Expected: PASS for every pair; if a pair fails, darken that tone's `ink` until it passes and record the new value in the spec's section 6.

- [ ] **Step 3: Implement the rest**

`aria-label`s on both range inputs and the email field; one `h1` per page; `GhostYear` `aria-hidden`; animations off under `useReducedMotion()`; `+not-found.tsx` renders `notFound.title` and a link home in the route language.

- [ ] **Step 4: Run check**

Run: `pnpm check`  Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "fix(a11y): contrast test, reduced motion, labels and the not-found screen"
```

### Task 19: Launch

**Files:**
- Modify: `app.config.ts` (`owner`, `extra.eas.projectId`), `README.md`, `CLAUDE.md`, `.github/workflows/check.yml` (copy Tenderko's: pull requests only)

- [ ] **Step 1: Bundle hygiene**

Run: `pnpm export:web && for f in dist/client/_expo/static/js/web/*.js; do grep -l -E 'neondatabase|resend' "$f"; done; echo "done"`  Expected: no file names printed before `done`.

- [ ] **Step 2: Accounts and secrets (maintainer's go-ahead for each)**

Ask, then: create the Expo organisation `penzija2060`; `eas init`; create the Neon project `penzija-2060` (Frankfurt) with a `main` branch for production and a `preview` branch, run `pnpm db:migrate`, `pnpm roadmap:seed`, `pnpm mps:import`, `pnpm reviewers add …` against each; create the Resend API key. Two EAS environments, because `expo export` always builds with `NODE_ENV=production` and the site fails closed without its variables: **`preview`** (`DATABASE_URL` = the preview branch, `RESEND_API_KEY`, `EMAIL_FROM` = the test sender, `EMAIL_HMAC_KEY`, `RATE_LIMIT_SALT`, `PUBLIC_ORIGIN` = the preview URL, `VIBER_URL`, `CONTACT_EMAIL`) and **`production`** (the same names with production values; `EMAIL_HMAC_KEY` is generated once, 32 random bytes hex, and never changed). `deploy:web` = `pnpm export:web && npx eas-cli deploy --environment preview`; `deploy:web:prod` = `… --environment production`.

- [ ] **Step 3: Neon integration check (manual, once)**

Against the Neon dev branch with `DATABASE_URL` set, run `pnpm tsx scripts/neon-check.ts` (write it in this step: creates two pledges, confirms both with `Promise.all`, asserts distinct numbers; posts three simultaneous pledges for one email and asserts one row; then deletes its rows). Expected: `ok`. PGlite proves the SQL; this proves the neon-http driver behaves the same.

- [ ] **Step 4: Preview deploy and smoke test**

`pnpm deploy:web` (the `preview` environment) → preview URL. Check `/`, `/en`, `/recept/3`, `/recept/11` (404), `/patot`, `/pratenici`, `/sitemap.xml`, `/api/health` (`db: true`); join with the maintainer's own address → email arrives → confirm page → `#1`; re-open the emailed link and confirm again → still `#1`; `curl -sI <preview>/dobredojde?m=x` and `<preview>/pregled` show `Cache-Control: no-store`.

- [ ] **Step 5: Maintainer's content review**

Walk every Macedonian page with the maintainer; corrections land as `content:` commits; each factual correction after launch is also a `CHANGELOG` entry.

- [ ] **Step 6: Public launch gates (maintainer's go-ahead)**

The site may go public only when: the production sender is decided and `EMAIL_FROM` is a verified sender (spec section 9); one confirmation email has been delivered to an address outside the maintainer's own domain and confirmed through the page; `join.previewNotice` no longer shows. Then `gh repo create penzija-2060 --public --source . --push` (ask first); `pnpm deploy:web:prod`; verify `https://penzija2060.expo.app`.
```bash
git add -A && git commit -m "docs: launch notes, environments and review checklist"
```

---

## Changes in revision 2 (after external review, 2026-11-28)

Accepted and applied: supporter numbering separated from the count (`lastAssignedNumber`, sequence semantics stated: unique and increasing, gaps possible); confirmation moved to a GET page plus POST (mail scanners); separate confirm and manage tokens with stored expiry, resend issues a new token; deletion semantics decided (rejoin allowed, number retired); fail-closed production for missing database or email configuration, no tokens in logs; review `login`/`logout` actions and the cookie contract spelled out, `REVIEW_COOKIE_SECRET` removed (not needed); single-statement confirmation on neon-http plus a one-off Neon integration check; rate limiter trusts only `cf-connecting-ip`, uses HMAC for email keys, atomic upsert, TTL cleanup, concurrency test; roadmap seed count 21; sitemap count 38; `supporterLabel` always returns a label; language toggle keeps query and hash; four MP position categories with mandatory source URLs and append-only history; endorsement publish consent and `verifiedHow` required for approval; privacy page names Neon and Resend and states retention; missing dev dependencies added (`satori`, `@resvg/resvg-js`, `@testing-library/react-native`, `test-renderer`); `Rise`, `useHydrated`, `useReducedMotion` created in Task 2; `validateAction` split into pure `parseAction` plus repository rules; structured `ASSUMPTIONS` and `PRESETS` with source ids; URL inputs win over stored inputs; calculator clamping rule made consistent; calculator test thresholds recomputed independently (entry-fee cost ≈ 41,700, blueprint pension ≈ 17,900 for the defaults; the mocks' figures were placeholders); scaffold pinned to the `sdk-58` template; `.git` excluded from the scaffold copy; content task moved before the calculator UI and the pledge flow before the home page so no task depends on a later one; `DocumentTitle` and noindex reminders per task; the step-10 teal exception documented; no stored language preference (the URL is the choice).

## Changes in revision 3 (after the Fable package-level review, 2026-11-28)

Applied: a repeated confirmation re-issues a fresh manage token and redirects to the welcome page, so the emailed link is the durable way to see the number and delete (the earlier design had no working manage link in any email); `Cache-Control: no-store` for the private pages comes from the expo-router plugin's `pageHeaders` option, because a loader's `Response` headers are discarded for HTML (verified in expo-server 58.1.0); a `preview` EAS environment, since `expo export` builds with `NODE_ENV=production` and the site fails closed without its variables; `isSameOrigin` on every write route; a dedicated `EMAIL_HMAC_KEY` that never rotates, with both secrets required in production; automatic purge of pending pledges older than 7 days and honest retention wording for rate-limit rows; Jest pinned to 29 (Jest 30 renamed `--testPathPattern`); `expect(value, message)` removed; `expo-clipboard` installed for `CopyButton`; `MiddlewareSettings` imported from `expo-server` (not exported by `expo-router/server`); `Rise` declared a rewrite without Reanimated; the `+html.tsx` `pathname` prop confirmed in `@expo/router-server` 58.0.24, fallback removed; `generateMetadata` tolerates a missing request; the review API gets a `handleReview(db, request)` seam for tests; footer anchor `#greska` as in the spec; the Task 8 rate-limit check corrected (per-address limit trips on the 4th request).

Rejected after checking: "`react-native-mmkv` has no reliable web implementation" (it ships `src/web/getLocalStorage.ts`, and Big Three and Tenderko run on it in production); "Tenderko is likely a mobile app" (it is a web-only Expo Router site); "Jest's second project breaks Task 1" (it matches no files, which Jest tolerates; `--passWithNoTests` added anyway). Unverifiable from types, handled with a fallback: whether SDK 58 passes `pathname` to the `+html.tsx` root component.
