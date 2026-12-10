# Machine-readable pages and writing to an MP — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A pasted penzija2060.com address gives ChatGPT, Claude or Gemini a correct, sourced answer; every public page has a Markdown twin and the site has `llms.txt` / `llms-full.txt`; `/pratenici` shows every MP's official address with a link that opens the visitor's mail program.

**Architecture:** The content is already typed data in `src/features/*/data/*.ts` and the live data comes through loaders over Neon; both the HTML pages and the new Markdown twins render from those same functions. The HTML gains landmarks, row semantics, source addresses and dates so a fetcher's text extraction reads well; one server middleware answers `<path>.md` and `Accept: text/markdown`; JSON-LD is derived from the same metadata as `<head>`. The MP address is one new column from the Assembly's open-data dataset, joined by the id the site already uses.

**Tech Stack:** Expo SDK 58 (Expo Router server output, `expo-server` middleware), React Native Web, Unistyles 3, Drizzle + Neon (PGlite in tests), Jest (`app` and `db` projects), tsx scripts, `@mozilla/readability` + `linkedom` (dev only, for the readability gate), Lefthook.

**Spec:** `docs/superpowers/specs/2026-12-10-machine-readable-and-mp-contact-design.md` (read it first; `CLAUDE.md` and the launch design `docs/superpowers/specs/2026-11-28-penzija-2060-design.md` stay in force).

## Global Constraints

- Every page route module in `src/app/` (`.tsx`) starts with `import "@/bootstrap";`; a route declares its own `export const loader = <name>;` and the `/en` twin re-exports only `default` and `generateMetadata` (`src/lib/__tests__/routes.test.ts` enforces it for page routes only). `+api.ts` routes and `+middleware.ts` are plain modules like `src/app/robots.txt+api.ts`: no React, no bootstrap import; they import translation objects (`mk`, `en`) directly, never `t()`.
- Every module under `src/features/*/data/` exports `UPDATED` (Task 1); that includes the modules this plan creates (`calculator/data/examples.ts`, `about/data/organisation.ts`, `faq/data/faq.ts`).
- Spec section 9 (amendments after the external reviews) overrides earlier spec sections where they differ; every task below already reflects it.
- All user-facing strings go through `src/i18n/en.ts` and `mk.ts` (`mk` is typed against `en`). The country is "Македонија" / "Macedonia". The maintainer is "програмер што работи во Скопје".
- Numbers: never `Intl` for Macedonian; `formatNumber` / `useFormat()` with mk `{ group: ".", decimal: "," }`, en `{ group: ",", decimal: "." }`; a number and its unit glued with U+00A0. Dates through `formatDate(iso, language)` (mk `10.12.2026`, en `10 December 2026`).
- No third-party script, style, font or analytics. Nothing leaves the server but Neon and Resend. No new personal data about visitors. The MP address is the only field taken from the Assembly's dataset.
- Unistyles only (no RN `StyleSheet`, no hardcoded colours or spacing); `T[]` not `Array<T>`; no `!`; `export default function` for components; `Pressable` over touchables; `useEffect` only for side effects; sort with `compareText`, never `localeCompare`.
- Request budget: `SUBREQUEST_BUDGET = 7` statements + sends per request path (`src/lib/__tests__/subrequests.db.test.ts`); every new server path joins that test.
- Zero layout shift: `pnpm cls <origin>` must report `CLS 0.00` for every route (including the new ones) before a UI task is done; nothing rendered after first paint may move anything.
- Private pages (`/pregled`, `/potvrdi`, `/dobredojde`, `/odjavi`, `/en/...`) and `/api/*` have no Markdown twin, no JSON-LD and are not in `llms*.txt`.
- Commits follow Conventional Commits (body lines ≤ 100 chars). `pnpm check` (lint, fmt:check, typecheck, test) green at every commit; Lefthook runs format/lint/typecheck on commit and tests on push.
- Production deploys, migrations on the production database and `pnpm mps:import` against production are maintainer-approved steps (Task 14), never run by an implementer.

## Review Focus

Inputs the spec implies but no task's tests would otherwise exercise; each gets a test in the task that owns it:

1. **`Accept: text/html, text/markdown;q=0.9`** (a browser that lists both) must receive HTML, and `Accept: text/markdown, */*;q=0.1` must receive Markdown; a bare `Accept: */*` receives HTML. → Task 8 tests.
2. **`/recept/11.md`, `/pregled.md`, `/api/health.md`, `/en/pregled.md`** must be 404 (plain text), never a twin and never a 500. → Task 8 tests.
3. **A fact value with a `|` or a line break** must not break the Markdown table (escape `|` as `\|`, collapse line breaks to spaces). → Task 7 tests.
4. **The MP CSV with an address missing or not at `sobranie.mk`** (an empty cell, `name@gmail.com`, a stray space) must fail the import naming the row; a `NULL` in the table must render as "—" and no link. → Task 10 and Task 11 tests.
5. **A step page's extracted text under a 400-character cap** must still start with the step title, not the menu or "1 2 3 4 5 6 7 8 9 10". → Task 3 (`pnpm readable`) and its unit test on the rendered order.

---

### Task 1: Content "updated" dates and the pre-commit check

**Files:**
- Create: `src/lib/updated.ts`, `src/lib/__tests__/updated.test.ts`, `scripts/check-updated.ts`, `src/components/ui/UpdatedLine.tsx`, `src/components/ui/__tests__/updatedLine.test.tsx`
- Modify: `src/features/recipe/data/steps.ts`, `src/features/calculator/data/assumptions.ts`, `src/features/calculator/data/presets.ts`, `src/features/home/data/home.ts`, `src/features/roadmap/data/seed.ts`, `src/features/mps/data/letter.ts`, `src/features/allies/data/agreement.ts`, `src/features/about/data/changelog.ts`, `src/features/about/data/privacy.ts` (rename `PRIVACY_UPDATED` to `UPDATED`; update its one use in `PrivacyScreen.tsx`), `src/features/sources/data/sources.ts`, `lefthook.yml`, `package.json` (script `check:updated`), `src/i18n/en.ts` + `mk.ts` (`common.updated: "Updated {{date}}"` / `"Ажурирано {{date}}"`), `CLAUDE.md`

**Interfaces:**
- Produces: in every content data module `export const UPDATED = "yyyy-mm-dd";` (today's date at the time of the change; for this task, the date the task is committed). `src/lib/updated.ts`: `export const latestUpdated = (...dates: string[]): string` (max by string compare; throws on a value not matching `/^\d{4}-\d{2}-\d{2}$/`). `UpdatedLine` component: `({ dates: string[] })` renders `common.updated` with `useFormat().date(latestUpdated(...dates))` in a `Text variant="caption"` and `role="note"`. Later tasks (5, 6, 7, 8) consume `UPDATED` and `latestUpdated`.
- `scripts/check-updated.ts`: reads `git diff --cached --name-only`; for each staged file matching `src/features/*/data/*.ts` reads the staged content (`git show :<path>`), finds `export const UPDATED = "…"`, and exits 1 naming the file when it is absent or not today's date (local date, `yyyy-mm-dd`). Exit 0 when nothing matches. `UPDATED` lines themselves may be the only change (a date bump is a content change).

- [ ] **Step 1: Write the failing tests** — `updated.test.ts`: `latestUpdated("2026-12-06", "2026-12-10", "2026-11-30")` is `"2026-12-10"`; `latestUpdated("2026-12-6")` throws. A test that imports every `src/features/*/data/*.ts` via `readdirSync` + `readFileSync` and asserts each file contains `export const UPDATED = "` followed by a valid date. `updatedLine.test.tsx`: renders `<UpdatedLine dates={["2026-12-06","2026-12-10"]} />` under `LanguageProvider` for `mk` → text "Ажурирано 10.12.2026"; for `en` → "Updated 10 December 2026".
- [ ] **Step 2: Run them, expect failure** — `pnpm test --selectProjects app --testPathPattern updated` → FAIL (module not found / constants missing).
- [ ] **Step 3: Implement** `UPDATED` in every data module (today's date), `latestUpdated`, `UpdatedLine`, the i18n keys.
- [ ] **Step 4: Write `scripts/check-updated.ts`** as specified; `"check:updated": "tsx scripts/check-updated.ts"` in `package.json`; a new `pre-commit` command `updated: run: zsh -c 'mise exec -- pnpm check:updated'` in `lefthook.yml`.
- [ ] **Step 5: Prove the hook** — stage a one-character change to `src/features/home/data/home.ts` without bumping `UPDATED` to a wrong date: `pnpm check:updated` exits 1 naming the file; restore the date to today: exits 0. Unstage the test change.
- [ ] **Step 6: Run tests, expect pass** — same command → PASS. `pnpm check` → green.
- [ ] **Step 7: Document** — `CLAUDE.md`, section "Data and privacy": one bullet: "Every content data module exports `UPDATED` (yyyy-mm-dd); a commit that changes a file under `src/features/*/data/` must set it to today (`pnpm check:updated`, run by Lefthook). Pages show the latest of the modules they render (`UpdatedLine`); JSON-LD `dateModified` uses the same value."
- [ ] **Step 8: Commit** — `feat(content): an updated date on every content module, checked on commit`.

---

### Task 2: The readability gate (`pnpm readable`)

**Files:**
- Create: `scripts/readable.ts`, `scripts/readable/extract.ts`, `scripts/readable/__tests__/extract.test.ts` (Jest `app` project runs `src/**`; put the test at `src/lib/__tests__/readableExtract.test.ts` importing from `../../../scripts/readable/extract` instead if the Jest roots exclude `scripts/`; check `jest.config.js`)
- Modify: `package.json` (devDependencies `@mozilla/readability`, `linkedom`; script `"readable": "tsx scripts/readable.ts"`), `CLAUDE.md`

**Interfaces:**
- Produces: `extractText(html: string, url: string): { title: string; text: string }` in `scripts/readable/extract.ts`: parses with `linkedom`'s `parseHTML`, runs `new Readability(document).parse()` on a clone (Readability mutates); when it returns `null` (a document under its 500-character default threshold) falls back to the document's `<main>` element, and only without one to `body`. Text is built by walking the chosen element: one space between adjacent `th`/`td` cells, one `\n` after each block element (`p, li, tr, h1–h6, div, section, article, blockquote`), horizontal whitespace (`[ \t]+`) collapsed to one space without touching the inserted line breaks, each line trimmed, empty lines dropped.
- `scripts/readable.ts <origin> [--only=/path,...] [--show=600]`: fetches every route of `SITEMAP_PATHS` in both languages (import `SITEMAP_PATHS` from `@/lib/sitemap`, `localizedHref` from `@/i18n/route`) and checks, per page: (R1) the page's `<h1>` text (read from the HTML with linkedom) occurs within the first 400 characters of `text`; (R2) for a step page, every `fact.label[language]` is followed on the same line by `fact.value[language]` (strings from `STEPS`); (R3) for a step page, every `source.url` of every `sourceIds` of the step is in `text` of the page **or** in `text` of `/izvori` (fetched once per language); (R4) the `common.updated` string prefix ("Ажурирано" / "Updated") is in `text`; (R5) on `/presmetaj` and `/en/presmetaj`, for every row of `workedExamples()` the age, the formatted salary, the formatted today figure, blueprint figure and difference occur on one line, in that order; (R6) on `/pratenici` and `/en/pratenici`, for every row of the served data the member's name and address occur on one line (the page HTML is fetched from the stand-in, whose MPs come from `data/mps.csv` once Task 10 lands; before that R6 passes vacuously when no address is served). R5 and R6 are written in this task and start failing when Tasks 4 and 11 add the rows, which is what they are for. Prints the first `--show` characters per page, then `FAIL <route> R2: <label>` lines, exit 1 on any failure, else `ok: <n> pages`.

- [ ] **Step 1: Install** — `pnpm add -D @mozilla/readability linkedom`; if pnpm reports ignored build scripts, `pnpm approve-builds` and commit `pnpm-workspace.yaml`.
- [ ] **Step 2: Write the failing tests for `extractText`** — fixture A is the markup React Native Web emits for the landmarks: `<header><nav aria-label="…"><a>Почетна</a>…</nav><div>Пензија 2060</div></header><main><h1>Title</h1><p>…</p>…<div role="table"><div role="row"><div role="cell">Label</div><div role="cell">Value</div></div></div><table><tr><th>Label2</th><td>Value2</td></tr><tr><th>Empty</th><td></td></tr></table></main><footer>Foot</footer>`, with enough paragraph text (> 600 characters) to clear Readability's threshold: `text` starts with `Title`, matches `/^Label2\s+Value2$/m`, has `Label` and `Value` on one line (the `div[role=cell]` case: the implementer may need to treat `role="cell"` like `td`; the test states the requirement), has `Empty` as its own line, and contains neither `Почетна` nor `Foot`. Fixture B is the same with one short paragraph (under 500 characters): Readability returns `null`, the fallback is `<main>`, and `text` still starts with `Title` and contains no `Почетна`. Fixture C has a `<p>` with `a\n  b` inside: the line reads `a b`.
- [ ] **Step 3: Run, expect failure** — `pnpm test --selectProjects app --testPathPattern readableExtract` → FAIL.
- [ ] **Step 4: Implement `extractText` and `scripts/readable.ts`** as specified.
- [ ] **Step 5: Run the unit test, expect pass.** Then run the gate against the current build to record the baseline (expected to FAIL today; that is the point): in one terminal `pnpm export:web && pnpm cls:serve 8081`, wait for its "listening" line, and in a second terminal `pnpm readable http://localhost:8081 --only=/recept/3,/en/recept/3` → prints the extracted text and `FAIL` lines for R1 (nav first), R2, R3, R4. Paste the first 600 characters of `/recept/3` into the commit body as the "before".
- [ ] **Step 6: Document** — `CLAUDE.md`, rendering section: "`pnpm readable <origin>` (`scripts/readable.ts`) strips every public page the way a chatbot's fetcher does (Readability) and fails when the title is not in the first 400 characters, a fact row is split, a cited source's address is missing from the page and `/izvori`, or the updated date is absent. Run it like `pnpm cls`, against `pnpm export:web` + `pnpm cls:serve`, before calling a content or layout task done."
- [ ] **Step 7: Commit** — `test(readable): a gate that reads the pages as a fetcher does`.

---

### Task 3: Content before chrome, rows that keep their value, sources with addresses

**Files:**
- Modify: `src/components/layout/Page.tsx`, `src/components/layout/SiteHeader.tsx`, `src/components/layout/SiteFooter.tsx`, `src/features/recipe/components/StepNav.tsx`, `src/features/recipe/components/StepScreen.tsx`, `src/features/recipe/components/FactsTable.tsx`, `src/features/calculator/components/AssumptionsList.tsx`, `src/features/sources/components/SourcesScreen.tsx`, `src/features/recipe/components/SourceList.tsx`, every screen that renders inside `Page` (add `UpdatedLine` at the end of the main column: Home, Calculator, Recipe index, Step, Path, Allies, Mps, About, Sources, Privacy), `src/i18n/en.ts` + `mk.ts` (`sources.address: "Address"` / `"Адреса"`)
- Test: `src/components/layout/__tests__/page.test.tsx` (new or extend), `src/features/recipe/__tests__/stepScreen.test.tsx`, `src/features/recipe/__tests__/factsTable.test.tsx` (new), `src/features/sources/__tests__/sourcesScreen.test.tsx` (extend)

**Interfaces:**
- Consumes: `UpdatedLine`, `UPDATED` (Task 1).
- Produces: `Page` renders `SiteHeader` inside `<View role="banner">`, the column inside `<View role="main">`, `SiteFooter` inside `<View role="contentinfo">` (React Native Web emits `<header>`, `<main>`, `<footer>`; `SiteHeader`'s existing `role="navigation"` stays). `StepNav` root gets `role="navigation"` and `aria-label={t("recipe.stepsNav")}` (new key: "Steps of the recipe" / "Чекорите на рецептот"). `FactsTable` rows render `<Text style={styles.label}>{label}</Text><Text aria-hidden style={styles.sep}>: </Text><Text variant="strong">{value}</Text>` **or** a real table — the implementer tries `View role="table"` first and checks the rendered HTML; if RNW emits `div`, uses the visible separator (a ":" in the label's colour, styled so the layout is unchanged: `styles.sep` with `position: absolute` is **not** allowed because extractors keep DOM order, not position; the separator sits inline after the label). `SourcesScreen` shows the full `source.url` as `Text variant="mono"` (wrapping, `styles.address`) under the host line, and `displayHost` is kept. Every screen ends its main column with `<UpdatedLine dates={[...]} />` listing the `UPDATED` of the modules it renders (Home: home, steps, seed; Step: steps, sources; Calculator: assumptions, presets; Path: seed and `data.updatedAt ?? UPDATED`; Allies: agreement; Mps: letter; About: changelog; Sources: sources; Privacy: privacy).

- [ ] **Step 1: Write the failing tests** — `page.test.tsx`: `render(<Page><Text>x</Text></Page>)` has elements with roles `banner`, `main`, `contentinfo`, and the `main` element appears **after** `banner` in `screen.UNSAFE_root` traversal order (document order; the design wants chrome extractors drop, not reordering). `factsTable.test.tsx`: for `must(stepByNumber(3))`, every row's accessible text equals `${label}: ${value}` (query `getAllByRole("listitem")` or `row` and read `toHaveTextContent`). `stepScreen.test.tsx`: the step title is rendered before any `StepNav` link in traversal order **is not required** (visual order stays); instead assert `getByRole("navigation", { name: "Чекорите на рецептот" })` exists and `getByRole("note")` has text starting "Ажурирано". `sourcesScreen.test.tsx`: the full `url` of `must(sourceById("mapas-ar-2024"))` is in the document as text.
- [ ] **Step 2: Run, expect failure** — `pnpm test --selectProjects app --testPathPattern "page|factsTable|stepScreen|sourcesScreen"` → FAIL.
- [ ] **Step 3: Implement** as in Interfaces.
- [ ] **Step 4: Run, expect pass.** `pnpm check` green.
- [ ] **Step 5: Gates** — `pnpm export:web && pnpm cls:serve 8081` then `pnpm cls http://localhost:8081` → `worst CLS 0.00`; `pnpm readable http://localhost:8081` → `ok` (R1 passes because Readability drops `header`/`nav`/`footer`; if R1 still fails for a page, the implementer reports which element precedes the `h1` in the extracted text and fixes its landmark; the gate, not the guess, decides). `pnpm en:audit http://localhost:8081` → no findings.
- [ ] **Step 6: Commit** — `feat(web): landmarks, fact rows that read as label: value, full source addresses, updated dates`.

---

### Task 4: Worked examples under the calculator

**Files:**
- Create: `src/features/calculator/data/examples.ts`, `src/features/calculator/components/WorkedExamples.tsx`, `src/features/calculator/__tests__/examples.test.tsx`
- Modify: `src/features/calculator/components/CalculatorScreen.tsx` (render `WorkedExamples` below the panel, above `AssumptionsList`), `src/i18n/en.ts` + `mk.ts` (`calculator.examples.*`: `title` "Three worked cases" / "Три пресметани примери", `columns.case` "Case" / "Пример", `columns.today` "Today's rules" / "Денешни правила", `columns.blueprint` "Пензија 2060", `columns.difference` "Difference a month" / "Разлика месечно", `caseLabel` "Age {{age}}, {{salary}} MKD a month ({{preset}})" / "{{age}} години, {{salary}} ден. месечно ({{preset}})", `note` "Computed with the assumptions below, as of {{date}}." / "Пресметано со претпоставките подолу, состојба {{date}}.")

**Interfaces:**
- Consumes: `compare(inputs): Comparison`, `PRESETS`, `Preset` (`key`, `salary`, `label`), `UPDATED` from `assumptions.ts` (Task 1), `useFormat()`.
- Produces: `examples.ts`: `export const UPDATED = "<today>"` (Task 1's rule); `export const EXAMPLE_CASES: { age: number; preset: PresetKey }[] = [{ age: 25, preset: "average" }, { age: 35, preset: "average" }, { age: 45, preset: "average" }, { age: 30, preset: "minimum" }];` and `export function workedExamples(): { age: number; preset: Preset; comparison: Comparison }[]` (resolves presets, calls `compare({ age, salary: preset.salary })`). `WorkedExamples` component (no props) renders a `View role="table"` with a header row and one row per case, figures in `Text variant="mono"`, all text server-rendered (no store, no `useHydrated`), then the `note` with `formatDate(UPDATED)`, inside an `InfoCard`-style card like `AssumptionsList`. `nativeID="primeri"`.

- [ ] **Step 1: Write the failing tests** — `workedExamples()` returns 4 rows and each `comparison` deep-equals `compare({ age, salary })`; `render(<WorkedExamples />)` in `mk` shows the four case labels with Macedonian grouping (`formatNumber(preset.salary, "mk")`), a `role="table"`, and the formatted `comparison.difference` (use the `Comparison` field names from `model.ts`) per row; and, through `extractText` (Task 2) on `renderToStaticMarkup` of the component, each row's age, salary, today, blueprint and difference land on one line in that order (the extracted text is the promise, the role is not).
- [ ] **Step 2: Run, expect failure.**
- [ ] **Step 3: Implement** data, component, screen placement, strings.
- [ ] **Step 4: Run, expect pass.** `pnpm check` green.
- [ ] **Step 5: Gates** — `pnpm cls` on `/presmetaj` and `/en/presmetaj` (and the stored-inputs variants the script already runs) → 0.00; `pnpm readable --only=/presmetaj,/en/presmetaj` → ok; `pnpm en:audit` → none.
- [ ] **Step 6: Commit** — `feat(calculator): three worked cases in the server HTML`.

---

### Task 5: The FAQ page (`/prasanja`, `/en/prasanja`)

**Files:**
- Create: `src/features/faq/data/faq.ts`, `src/features/faq/components/FaqScreen.tsx`, `src/features/faq/__tests__/content.test.ts`, `src/features/faq/__tests__/faqScreen.test.tsx`, `src/app/prasanja.tsx`, `src/app/en/prasanja.tsx`
- Modify: `src/lib/sitemap.ts` (`"/prasanja"` after `"/patot"`), `src/navigation/nav.ts` (`FOOTER`: `{ label: "footer.faq", href: "/prasanja" }` first), `src/i18n/en.ts` + `mk.ts` (`footer.faq`, `faq.title` "Questions and answers" / "Прашања и одговори", `faq.lead`, `faq.description` for metadata), `scripts/cls.ts` (`/prasanja`, `/en/prasanja`), `scripts/en-audit.ts` (`/en/prasanja`), `src/features/home/components/FounderBand.tsx` or `HomeScreen.tsx` (one `TextLink` to `/prasanja` with `faq.homeLink` "Questions people ask" / "Прашања што ги добиваме"), `src/features/about/components/*` (one link under the about text), `src/lib/__tests__/sitemap.test.ts` (count 20 paths → 40 URLs)

**Interfaces:**
- Consumes: `Source`, `sourceById`, `SourceList` (recipe) or an equivalent list of sources per answer, `UpdatedLine`, `pageMetadata`, `shareImage`, `Page`, `Heading`, `Text`, `useLanguage`.
- Produces: `faq.ts`: `export type FaqEntry = { id: string; question: LocalizedText; answer: LocalizedText; sourceIds: string[] }`; `export function faqAnswer(entry: FaqEntry, language: Language): string` (the static `answer[language]` with `{{…}}` placeholders filled from `workedExamples()` for `kolku-gubam`, formatted with `formatNumber(…, language)`; the only place that composes an answer; `FaqScreen`, `faqMd` and `faqPage` all call it); `export const FAQ: FaqEntry[]` with 12–16 entries covering at least the ten questions listed in spec 5.2 (ids: `vtor-stolb`, `clen-120`, `rokovi`, `kolku-gubam`, `pet-baranja`, `koj-stoi`, `sto-da-napravam`, `koj-fond`, `vlezna-provizija`, `za-ili-protiv`, …); `export const UPDATED`. Every answer: 2–5 sentences, every number with its date, ≥ 1 `sourceIds` that exist in the registry; the `kolku-gubam` answer quotes one row of `workedExamples()` through `faqAnswer` (placeholders in the data, values computed at render time, never a literal figure). `FaqScreen` renders `h1`, lead, then per entry a `View nativeID={id}` with `Heading level="h2"` question, the answer paragraph (`faqAnswer(entry, language)`), the sources (`SourceList`-like, full titles linking to `/izvori#id`), and ends with `UpdatedLine dates={[UPDATED, sourcesUPDATED]}`. Routes: `prasanja.tsx` exports `default` (the screen), `generateMetadata` (`pageMetadata({ language, path: "/prasanja", title: t.faq.title, description: t.faq.description, image: shareImage(language), origin: publicSiteOrigin(request) })`) and no loader; `en/prasanja.tsx` re-exports `default` and `generateMetadata`.

- [ ] **Step 1: Write the failing tests** — `content.test.ts`: `FAQ.length` between 12 and 16; ids unique and `^[a-z0-9-]+$`; every `sourceIds` entry resolves with `sourceById`; every resolved answer (`faqAnswer(entry, language)`) in both languages has 2 to 5 sentences (split on `[.!?](\s|$)`), contains no unresolved `{{`, and no "Северна" / "North"; the set of ids contains the ten named above; `faqAnswer(kolku-gubam, "mk")` contains `formatNumber(<the quoted row's difference>, "mk")`. `faqScreen.test.tsx`: renders one `h1`, one `h2` per entry, each entry's `nativeID` present, a `role="note"` updated line; in `en` no Cyrillic outside source titles (reuse the approach of `aboutScreen.test.tsx`). `sitemap.test.ts`: `/prasanja` and `/en/prasanja` present.
- [ ] **Step 2: Run, expect failure.**
- [ ] **Step 3: Draft the content** in `faq.ts` from the steps, demands, kicker, roadmap seed, letter and the about page. Mark the module for the maintainer's review in the commit body ("content: maintainer review pending").
- [ ] **Step 4: Implement** screen, routes, footer link, home and about links, sitemap, cls/en-audit lists.
- [ ] **Step 5: Run, expect pass** (including `routes.test.ts`, which now sees `prasanja.tsx` and its twin). `pnpm export:web` lists no loader for `/prasanja` (none expected). `pnpm check` green.
- [ ] **Step 6: Gates** — `pnpm cls` → 0.00 on `/prasanja`, `/en/prasanja`; `pnpm readable` → ok; `pnpm en:audit` → none.
- [ ] **Step 7: Commit** — `feat(faq): the questions people ask, with sourced answers`.

---

### Task 6: JSON-LD

**Files:**
- Create: `src/lib/jsonld.ts`, `src/lib/__tests__/jsonld.test.ts`, `src/components/layout/JsonLd.tsx`, `src/features/about/data/organisation.ts`
- Modify: every public page route in `src/app/*.tsx` and `src/app/recept/*.tsx` (render `<JsonLd data={…} />` inside the screen's tree, or in the route component above the screen), `src/app/+html.tsx` (no change if `Head` works; see Step 3)

**Interfaces:**
- Consumes: `pageMetadata` inputs, `FAQ` (Task 5), `STEPS`, `latestUpdated`/`UPDATED` (Task 1), `serverEnv().contactEmail` (check `src/lib/env.server.ts` for the exact name) via the loader data where a page has one; `organisation.ts`: `export const UPDATED = "<today>"`, `export const FOUNDER_NAME = "Mihajlo Simevski"`, `export const FOUNDED = "2026-12-06"` (the campaign began with the site; the about page says so), `export const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/"`.
- Produces: `jsonld.ts`: `organization(origin: string, email?: string): JsonLdObject`, `webSite(origin: string): JsonLdObject`, `faqPage(entries: FaqEntry[], language: Language): JsonLdObject` (each `acceptedAnswer.text` is `faqAnswer(entry, language)`), `article(step: Step, language: Language, origin: string, dateModified: string): JsonLdObject`, `breadcrumbs(items: { name: string; path: string }[], origin: string, language: Language): JsonLdObject`, and `serializeJsonLd(data: JsonLdObject | JsonLdObject[]): string` (JSON with `<` escaped as `<`). `JsonLd` component: `({ data })` renders `<script type="application/ld+json">` with `serializeJsonLd(data)` through Expo Router's `Head` (`import Head from "expo-router/head"`) so it lands in the server `<head>`; the test asserts on the rendered string via the component's helper, the integration proof is Step 6.

- [ ] **Step 1: Write the failing tests** — `organization("https://penzija2060.com", "zdravo@penzija2060.com")` has `@type: "Organization"`, `url`, `logo` ending `/favicon-192.png`, `foundingDate: "2026-12-06"`, `founder.name === FOUNDER_NAME`, `email`; without email the key is absent. `faqPage(FAQ, "mk").mainEntity.length === FAQ.length`, each `@type: "Question"` with `acceptedAnswer.text === faqAnswer(entry, "mk")`. `article(step3, "en", origin, "2026-12-10")` has `headline === step.title.en`, `datePublished: "2026-12-06"`, `dateModified: "2026-12-10"`, `inLanguage: "en"`, `isAccessibleForFree: true`, `license === LICENSE_URL`, `mainEntityOfPage` ending `/en/recept/3`. `serializeJsonLd({ a: "</script>" })` contains no `</script>`.
- [ ] **Step 2: Run, expect failure.**
- [ ] **Step 3: Implement** `jsonld.ts`, `organisation.ts`, `JsonLd`. Spike `Head` once: render a page with `pnpm web`, `curl` it, confirm the script tag is in `<head>` of the server HTML. If `Head` does not reach the server HTML in `web.output: "server"`, render the `<script>` in the body instead (Google accepts body JSON-LD); record which in `JsonLd.tsx`'s comment.
- [ ] **Step 4: Place it** — Home: `[organization, webSite]`; `/prasanja`: `faqPage`; each step: `[article, breadcrumbs([{recipe}, {step}])]`; other pages: `breadcrumbs` only where a crumb exists (`/recept/N` only; others skip).
- [ ] **Step 5: Run, expect pass.** `pnpm check` green.
- [ ] **Step 6: Integration proof** — `pnpm export:web && pnpm cls:serve 8081`; `curl -s localhost:8081/recept/3 | grep -o '<script type="application/ld+json">.*</script>' | head -c 400` shows the Article; same for `/` and `/prasanja`. `pnpm cls` → 0.00 (a `<script>` in head paints nothing). A FAQ rich result in Google is not a goal (spec 9.12); the criterion is: present in the server HTML, parses, required fields.
- [ ] **Step 7: Commit** — `feat(seo): JSON-LD for the organisation, the FAQ and the steps`.

---

### Task 7: Markdown renderers

**Files:**
- Create: `src/lib/markdown/helpers.ts`, `src/lib/markdown/pages.ts`, `src/lib/markdown/index.ts`, `src/lib/markdown/__tests__/helpers.test.ts`, `src/lib/markdown/__tests__/pages.test.ts` (snapshots under `__snapshots__/`)

**Interfaces:**
- Consumes: `STEPS`, `Step`, `Fact`, `sourceById`, `ASSUMPTIONS`, `PRESETS`, `workedExamples` (Task 4), `FAQ` (Task 5), `ROADMAP_SEED` types `RoadmapItem`, `PublicEndorsement`, `MpRow`, `MP_LETTER`, `CHANGELOG`, `PRIVACY_*` data, `HomeCounts`, `formatNumber`, `formatDate`, translation trees `mk`/`en` (import the objects directly; no React), `localizedHref`, `UPDATED` constants, `latestUpdated`.
- Produces (`index.ts` re-exports): 
  - `helpers.ts`: `heading(level: 1|2|3, text: string): string`, `table(rows: string[][], header?: string[]): string` (escapes `|` → `\|`, collapses `\r?\n` → space), `footnotes(sourceIds: string[], language: Language): { marks: Map<string, string>; block: string }` (numbered `[^1]` in first-seen order; each line `[^n]: <title[language]>, <publisher>, <checkedOn formatted> · <url>`), `frontMatter(args: { title: string; path: string; language: Language; origin: string; updated: string }): string` (the `> Пензија 2060 · … · HTML: … · <other language>: …` block of spec 5.4).
  - `pages.ts`: one function per public page, all `(input, ctx: { language: Language; origin: string }) => string`: `homeMd(data: { counts: HomeCounts; demands: RoadmapItem[] })`, `calculatorMd()`, `recipeIndexMd()`, `stepMd(step: Step)`, `pathMd(data: { milestones: RoadmapItem[]; demands: RoadmapItem[]; updatedAt: string | null })`, `faqMd()`, `alliesMd(data: { organisations: PublicEndorsement[]; experts: PublicEndorsement[] })`, `mpsMd(rows: MpRow[])`, `aboutMd()`, `sourcesMd()`, `privacyMd()`. Each returns the whole document ending with one `\n`. `mpsMd` groups by party as the page does (alphabetical by `compareText`), one table per group with columns name, constituency, position label, date, source; the `email` column is added in Task 12. Letters render in a fenced block.

- [ ] **Step 1: Write the failing tests** — `helpers.test.ts`: `table([["a|b", "c\nd"]])` is `| a\\|b | c d |` row; `footnotes(["ujp-rates-2019","financethink-ps61","ujp-rates-2019"], "mk").marks.size === 2` and the block has 2 lines with the sources' `url`s. `pages.test.ts`: `stepMd(step3, { language: "mk", origin })` starts with `# ${step3.title.mk}`, contains every `fact.label.mk` and `fact.value.mk` in one table row, contains `8,50%` (mk formatting) and every cited source's URL; `stepMd(step3, { language: "en", … })` contains `8.50%` and `/en/recept/3`; a snapshot of **every** renderer in **both** languages with deterministic fixtures (`homeMd` with counts `{ supporters: 1247, lastNumber: 1250, organisations: 3, mpsFor: 2, mpsTotal: 120 }` and two demands; `pathMd` with two milestones, two demands, `updatedAt: "2026-12-09"`; `alliesMd` with one organisation and one person; `mpsMd` with two `seedMp`-shaped rows, positions `for` with date and `no_reply`; the static pages with no input), and per renderer at least these assertions: mk output contains `1.247`-style grouping and `10.12.2026`-style dates where a number or date appears, en output `1,247` and `10 December 2026`; every source cited appears as its full URL; the updated line is present; every internal link is `${origin}${localizedHref(path, language)}.md`-shaped (or `/index.md` for home) in the page's language; `faqMd` contains `faqAnswer(kolku-gubam, language)` verbatim.
- [ ] **Step 2: Run, expect failure.**
- [ ] **Step 3: Implement** helpers and pages.
- [ ] **Step 4: Run, expect pass; review the snapshots by eye** (read them: are the headings in order, are the numbers Macedonian in mk and English in en, is nothing of the chrome present?). `pnpm check` green.
- [ ] **Step 5: Commit** — `feat(markdown): every public page rendered as Markdown from the same data`.

---

### Task 8: Markdown twins through the middleware, and the alternate link

**Files:**
- Modify: `src/app/+middleware.ts`, `src/app/+html.tsx`, `src/lib/__tests__/middleware.test.ts` (extend or create), `src/lib/__tests__/subrequests.db.test.ts`
- Create: `src/lib/markdown/serve.server.ts`, `src/lib/markdown/__tests__/serve.db.test.ts`, `src/lib/markdown/negotiate.ts`, `src/lib/markdown/__tests__/negotiate.test.ts`

**Interfaces:**
- Consumes: Task 7 renderers; `requireDb`, `serverEnv().sampleMode`, `siteCounts`, `demands`, `roadmapSnapshot`, `approvedEndorsements`, `mpsWithLatestPosition`, `touchRetention` is **not** called; `isStepPath`, `SITEMAP_PATHS`, `localizedHref`, `routeLanguage`, `stripLanguage`, `publicSiteOrigin`, `notFoundHtml`.
- Produces: `negotiate.ts`: `prefersMarkdown(accept: string | null): boolean` (parse media ranges with `q`, default 1, a malformed `q` reads as 1, `q=0` means rejected; true iff `text/markdown` is listed explicitly with q > 0 and its q > the best q of `text/html` and `*/*`; equal q → HTML). `markdownPath(pathname: string): { page: string; language: Language } | null` (`/recept/3.md` → `{ page: "/recept/3", language: "mk" }`, `/en/index.md` → `{ page: "/", language: "en" }`, `/index.md` → `/`; `null` when no `.md` suffix). `serve.server.ts`: `renderMarkdown(page: string, language: Language, origin: string, db?: AnyDb): Promise<string | null>` (null when `page` is not a public page or a step out of range; reads the DB only for `/`, `/patot`, `/sojuznici`, `/pratenici`; sample mode uses `sampleData`). Middleware: `unstable_settings.matcher.patterns` lists every public page pattern in both languages, `/recept/[n]`, **and** every `.md` address (a pattern that matches any path ending in `.md`, including private and API paths; check Expo's matcher syntax for a catch-all such as `/[...rest].md` or a regex, and prove with the exported `unstable_settings` in the test that `/pregled.md`, `/api/health.md`, `/a/b/c.md` match and `/pregled`, `/api/health` do not); the function distinguishes three cases: (a) `markdownPath(pathname)` resolves to a public page, or `prefersMarkdown(accept)` and the path is a public page → `200 text/markdown; charset=utf-8`, `Cache-Control: public, s-maxage=3600`, `Vary: Accept`; (b) any other `.md` address (private, API, unknown, a step out of range, a trailing slash such as `/recept/3.md/`) → `404 text/plain` "Not found\n" with `Vary: Accept` and `Cache-Control: no-store`; (c) everything else passes through (`undefined`), including an HTML request for a private page, and `/_expo/`; the existing step-404 behaviour is unchanged. `api/index.ts` `beforeHTMLResponse` also sets `vary: Accept` on every HTML response (spec 9.2). `+html.tsx`: `<link rel="alternate" type="text/markdown" href={markdownHref(pathname)} />` where `markdownHref("/") === "/index.md"`, `markdownHref("/en") === "/en/index.md"`, `markdownHref("/recept/3") === "/recept/3.md"`; omitted for private pages (`PRIVATE_PATHS` from `src/lib/sitemap.ts` — export it if not yet).

- [ ] **Step 1: Write the failing tests** — `negotiate.test.ts`: `prefersMarkdown("text/html, text/markdown;q=0.9") === false`; `prefersMarkdown("text/markdown, */*;q=0.1") === true`; `prefersMarkdown("*/*") === false`; `prefersMarkdown(null) === false`; `prefersMarkdown("text/markdown;q=0") === false`; `prefersMarkdown("text/markdown;q=0, */*") === false`; `prefersMarkdown("text/markdown, text/html") === false` (equal q); `prefersMarkdown("text/markdown;q=abc") === true` (malformed q reads as 1); `prefersMarkdown("text/markdown;q=0.5, text/html;q=0.4") === true`; `markdownPath` cases above plus `markdownPath("/recept/3") === null`, `markdownPath("/recept/3.md/") === null`. `middleware.test.ts` (build `Request`s and call the default export): `GET /recept/3.md` → 200, `content-type` starts `text/markdown`, body starts `# `; `GET /recept/3` with `Accept: text/markdown` → 200 markdown; same with `Accept: text/html,text/markdown;q=0.9` → `undefined` (pass through); `GET /recept/11.md`, `/recept/abc.md`, `/recept/0.md`, `/recept/3.md/` → 404 plain text; `GET /pregled.md`, `/en/pregled.md`, `/api/health.md` → 404 plain text, and each of those paths is matched by `unstable_settings.matcher` (a helper in the test applies the patterns the way Expo does, or the test imports Expo's matcher if it is exported; otherwise it asserts the pattern list contains the catch-all); `GET /pregled` with `Accept: text/markdown` → `undefined` (a private page is never negotiated); `GET /en/index.md` → body contains `/en/recept/`; every response has `Vary: Accept`. `serve.db.test.ts` (PGlite via `testDb`): `renderMarkdown("/pratenici", "mk", origin, db)` after `seedMp` contains the member's name; `renderMarkdown("/nema", "mk", origin)` is null. `subrequests.db.test.ts`: add `middleware(get("/index.md"))`, `/patot.md`, `/sojuznici.md`, `/pratenici.md` each ≤ `SUBREQUEST_BUDGET`.
- [ ] **Step 2: Run, expect failure.**
- [ ] **Step 3: Implement** `negotiate.ts`, `serve.server.ts`, the middleware, the head link. Mock `requireDb` in the middleware test as `subrequests.db.test.ts` does, or inject `db` through a `deps` parameter on an exported `handleMarkdown(request, deps)` the default export calls.
- [ ] **Step 4: Run, expect pass.** `pnpm check` green.
- [ ] **Step 5: Integration proof** — `pnpm export:web && pnpm cls:serve 8081`; `curl -si localhost:8081/recept/3.md | head -12` (200, markdown, Vary); `curl -s -H 'Accept: text/markdown' localhost:8081/en/patot | head -5`; `curl -si localhost:8081/recept/11.md | head -1` (404); `curl -s localhost:8081/ | grep -o '<link rel="alternate" type="text/markdown"[^>]*>'`; `curl -si localhost:8081/pregled.md | head -3` (404, `text/plain`); `curl -si localhost:8081/recept/3 | grep -i '^vary'` (`Vary: Accept` on the HTML; the `cls:serve` stand-in must apply `beforeHTMLResponse` the way `api/index.ts` does: check `scripts/cls-serve.ts` and share the function with the entry if it does not). `pnpm cls` → 0.00 (a head link paints nothing). `pnpm en:audit` → none.
- [ ] **Step 6: Commit** — `feat(markdown): every public page at <path>.md and under Accept: text/markdown`.

---

### Task 9: `llms.txt` and `llms-full.txt`

**Files:**
- Create: `src/app/llms.txt+api.ts`, `src/app/llms-full.txt+api.ts`, `src/lib/markdown/llms.server.ts`, `src/lib/markdown/__tests__/llms.db.test.ts`
- Modify: `src/lib/sitemap.ts` (robots.txt unchanged; export `PRIVATE_PATHS` if Task 8 did not), `src/lib/__tests__/subrequests.db.test.ts`, `src/i18n/en.ts` + `mk.ts` (`llms.description` one paragraph per language describing the site for `llms.txt`; `llms.pageDescriptions.<key>` one sentence per public page)

**Interfaces:**
- Consumes: Task 7 renderers, Task 8 `renderMarkdown` **not** used for the full file (budget); instead `llms.server.ts` calls the repository functions once each: `siteCounts(db)`, `demands(db)`, `roadmapSnapshot(db)`, `approvedEndorsements(db, kind)` once per kind (its signature is `(db, kind)`; the allies loader calls it twice), `mpsWithLatestPosition(db)`: six statements in all, inside the budget of seven; the test measures it.
- Produces: `llmsTxt(origin: string): string` (static: `# Пензија 2060`, the description paragraph in mk then en, `## Страници` with `- [title](origin/path.md): description` per public page mk, `## Pages` en, then `## Full` with `origin/llms-full.txt`). `llmsFullTxt(origin: string, db?: AnyDb): Promise<string>` (every twin, mk first then en, joined by `\n\n---\n\n`). Both routes: `GET` → `text/plain; charset=utf-8`, `Cache-Control: public, s-maxage=3600`; `llms-full.txt` answers 503 without a database in production (`requireDb` throws `StatusError(503)` as loaders do).

- [ ] **Step 1: Write the failing tests** — `llms.db.test.ts`: `llmsTxt(origin)` contains every `SITEMAP_PATHS` entry twice (`${origin}${localizedHref(p,"mk")}.md`-style, with `/index.md` for `/`) and the `llms-full.txt` address; `await llmsFullTxt(origin, db)` contains `# ` + step 3's mk title and en title, the seeded MP's name, and `---` separators count = 2 × pages − 1. `subrequests.db.test.ts`: `GET /llms-full.txt` ≤ budget (expected 6). `llms.db.test.ts` also: with `NODE_ENV=production` and no `DATABASE_URL` (mock `requireDb` to throw `StatusError(503)` as the loader tests do) `GET /llms-full.txt` → 503, and `GET /llms.txt` → 200 (static).
- [ ] **Step 2: Run, expect failure.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run, expect pass.** `pnpm check` green.
- [ ] **Step 5: Integration proof** — `curl -s localhost:8081/llms.txt | head -20`; `curl -s localhost:8081/llms-full.txt | wc -c` (expect tens of KB); `pnpm en:audit` → none (the audit does not cover these; Task 13 extends it).
- [ ] **Step 6: Commit** — `feat(markdown): llms.txt and llms-full.txt`.

---

### Task 10: The MP address in the data

**Files:**
- Modify: `data/mps.csv` (fifth column `email`), `data/mps.sources.md`, `src/features/mps/utils/csvParse.ts`, `src/features/mps/types.ts` (`MpInput.email: string`, `MpRow.email: string | null`), `src/db/schema.ts` (`email: text("email")` on `mps`), `src/features/mps/repository.server.ts` (`upsertMps` writes `email`; `mpsWithLatestPosition` selects it), `src/features/mps/utils/rows.ts` (`toMpRows` passes it), `src/features/mps/csv.server.ts` (column `email` after `constituency`; `HEADER` and `mk.mps.csv.*` key), `src/features/sample/sample.server.ts` (sample MPs get `email: "<initial>.<surname>@sobranie.mk"`-shaped fake values at `@example.sobranie.mk`? No: sample data must stay obviously fake and never a real-looking address — use `null`), `src/features/sources/data/sources.ts` (new primary source `sobranie-opendata-mps`: publisher "Собрание на Република Македонија — Отворени податоци" as the portal names itself (copy the exact name from the portal; names copied from sources stay as written), title mk "Пратеници 2024-2028 (отворени податоци, JSON)", en "Members of Parliament 2024-2028 (open data, JSON)", url `https://opendata.sobranie.mk/mk/dataset/pratenici-2024-2028`, `checkedOn` today), `scripts/mps-import.ts` (no change beyond the parser, verify), `src/test/fixtures.ts` (`seedMp` accepts `email`)
- Create: `drizzle/0003_*.sql` via `pnpm db:generate`, `scripts/mps-fetch.ts` (writes the joined CSV from the CKAN record: `package_show?id=pratenici-2024-2028` → `result.resources[0].url` → JSON; outputs `id,name,party,constituency,email` **keeping our `party` and `constituency` values and order from the existing file** and taking only `Email` by `UserId`; prints a diff summary; writes nothing unless every invariant holds: exactly 120 members, unique `UserId`s, every id of our CSV matched and no unknown id, every `Email` present and matching `/^[A-Za-z0-9.-]+@sobranie\.mk$/` with no surrounding whitespace, the resource `format` is JSON; a failure prints the row and exits 1 with the CSV untouched. The pattern deliberately rejects anything outside the Assembly's published shape; a future non-conforming address is a maintainer conversation, not a loosened regex), `package.json` script `"mps:fetch": "tsx scripts/mps-fetch.ts"`
- Test: `src/features/mps/__tests__/import.test.ts`, `import.db.test.ts`, `csvRoute.db.test.ts`, `upsert.db.test.ts`, `rows.test.ts`

**Interfaces:**
- Produces: `parseMpsCsv` accepts header `id,name,party,constituency,email`; a row whose `email` is empty or does not match the pattern throws `Error("mps csv: line N: email must be an address at sobranie.mk, found \"…\"")`. `MpInput.email: string`; `MpRow.email: string | null`. `upsertMps` writes it on insert and update. `handleMpsCsv` header gains `email` (translation key `mps.csv.email`: "Е-пошта"). `seedMp(db, { …, email? })`.

- [ ] **Step 1: Write the failing tests** — `import.test.ts`: a CSV with the five columns parses `email`; a row with `name@gmail.com` throws naming the line; an empty email throws; ` A.B@sobranie.mk` (leading space) and `A.B@sobranie.mk ` (trailing space) throw (no trimming of this column: the file is machine-written); a header without `email` throws. `import.db.test.ts`: after `upsertMps` of `data/mps.csv`, every row has `email` ending `@sobranie.mk` and 120 rows. `csvRoute.db.test.ts`: the header line contains `Е-пошта` and the seeded member's address. `rows.test.ts`: `toMpRows` carries `email`.
- [ ] **Step 2: Run, expect failure.**
- [ ] **Step 3: Write `scripts/mps-fetch.ts`**, run `pnpm mps:fetch`, inspect the diff of `data/mps.csv` (120 rows, only a new column; the three non-standard addresses `V.Adili-Emini`, `B.Stojanoski2`, `D.Jovanoska-Stojanoska` present).
- [ ] **Step 4: Implement** parser, types, schema, `pnpm db:generate` (commit the migration), repository, rows, CSV handler, fixture, registry entry.
- [ ] **Step 5: Update `data/mps.sources.md`** — replace the "no email address" sentence and the four-column table with the five-column one and the decision: "`email`: the member's official address from the same dataset (`Email`), the only extra field taken; an institutional contact of a public office holder, published by the Assembly on its portal for the public to use, reproduced unchanged with source and date. The dataset states no licence (`license_id` null, 'Лиценца не е обезбедена', checked 2026-12-10); the portal's contact is open.data@sobranie.mk; the maintainer decided on 2026-12-10 that no enquiry is needed: public office holders, public data published by the Assembly itself. Refresh: `pnpm mps:fetch`, review the diff, `pnpm mps:import`." Record "Checked on 2026-12-10, 120 of 120 with an address".
- [ ] **Step 6: Run, expect pass.** `pnpm check` green. Run the migration and import locally against the `cls:serve` stand-in if it reads the CSV (check `scripts/cls-db.ts`; it should pick up the column through `parseMpsCsv`).
- [ ] **Step 7: Commit** — `feat(mps): the members' official addresses from the Assembly's open data`.

---

### Task 11: Writing to an MP on the page

**Files:**
- Modify: `src/i18n/en.ts` + `mk.ts` (`privacy.mpAddresses`, one sentence for the maintainer's review: "The members' addresses on the MPs page are their official addresses from the Assembly's open data. The site records nothing about which member you write to; the message is written and sent in your own mail program." / "Адресите на пратениците на страницата за пратеници се нивните службени адреси од отворените податоци на Собранието. Сајтот не бележи кому пишуваш; пораката се пишува и праќа од твојата програма за е-пошта."), `src/features/about/components/PrivacyScreen.tsx` (render it under the "what is stored" block) and `src/features/about/data/privacy.ts` (`UPDATED` to today), `src/features/mps/components/MpTable.tsx` (column `email` + "Пиши" link), `src/features/mps/components/AskYourMp.tsx` (one sentence on the source of the addresses with the registry entry and date), `src/features/mps/components/MpsScreen.tsx` if the column header needs the breakpoint rule, `src/i18n/en.ts` + `mk.ts` (`mps.columns.email` "Email" / "Е-пошта", `mps.write` "Write" / "Пиши", `mps.writeTo` "Write to {{name}}" / "Пиши ѝ/му на {{name}}" → use the neutral "Пиши на {{name}}", `mps.noEmail` "—", `mps.addressesFrom` "Addresses from the Assembly's open data, checked {{date}}." / "Адресите се од отворените податоци на Собранието, проверено {{date}}."), `src/lib/markdown/pages.ts` (`mpsMd` adds the address column), `src/features/mps/__tests__/mpsScreen.test.tsx`, `src/lib/markdown/__tests__/pages.test.ts`
- Create: `src/features/mps/utils/mailto.ts`, `src/features/mps/__tests__/mailto.test.ts`

**Interfaces:**
- Consumes: `MpRow.email` (Task 10), `MP_LETTER.subject[language]`, `sourceById("sobranie-opendata-mps")`, `useFormat().date`.
- Produces: `mailtoHref(email: string, subject: string): string` → `mailto:${email}?subject=${encodeURIComponent(subject)}` (no body; spec section 8). `MpTable`: a cell `Text variant="mono"` with the address (or `mps.noEmail` when null) and, when an address exists, a `TextLink`/anchor with `href={mailtoHref(row.email, subject)}`, `aria-label={t("mps.writeTo", { name: row.name })}`, label `mps.write`; at `xs`/`sm` the address and link sit under the name as the constituency does; a header cell `mps.columns.email`. `AskYourMp` renders `mps.addressesFrom` with `date(source.checkedOn)` and a link to `/izvori#sobranie-opendata-mps`.

- [ ] **Step 1: Write the failing tests** — `mailto.test.ts`: `mailtoHref("A.B@sobranie.mk", "Прашање од избирач")` equals `mailto:A.B@sobranie.mk?subject=` + `encodeURIComponent("Прашање од избирач")`, and `new URL(href).searchParams.get("subject") === "Прашање од избирач"` (`get` decodes once; no `decodeURIComponent` on top, which would throw on a `%` in a future subject); `mailtoHref("A.B@sobranie.mk", "50% & more")` reads back as `"50% & more"`. `mpsScreen.test.tsx`: a row with `email` shows the address text and a link whose `href` starts `mailto:` and whose accessible name is `Пиши на <name>`; `extractText` (Task 2) over `renderToStaticMarkup` of the table with two members puts each name and its own address on one line (name A with address A, never with B); a row with `email: null` shows `—` and no `mailto:` link; the ask box contains "отворените податоци на Собранието" and the formatted `checkedOn`. `pages.test.ts`: `mpsMd` row contains the address.
- [ ] **Step 2: Run, expect failure.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run, expect pass.** `pnpm check` green.
- [ ] **Step 5: Gates** — `pnpm cls` on `/pratenici`, `/pratenici?partija=ВЛЕН`, `/en/pratenici` → 0.00; `pnpm readable --only=/pratenici,/en/pratenici` → ok; `pnpm en:audit` → none (the addresses are ASCII; the `--allowed` output lists nothing new). Open `/pratenici` in a browser, press one "Пиши": the mail program opens with the recipient and the subject.
- [ ] **Step 6: Commit** — `feat(mps): write to your MP, address and subject filled in`.

---

### Task 12: English audit over the Markdown twins

**Files:**
- Modify: `scripts/en-audit.ts` (a second list `MARKDOWN: { route: string }[]` = every `/en/...md` twin + `/llms.txt` + `/llms-full.txt`; for `text/markdown` and `text/plain` responses the script audits the body as text with the same `cyrillicIn` and `MK_GROUPING` checks; for `/llms.txt` the English description paragraph and the `## Pages` section (the renderer marks the English part with an HTML comment `<!-- en -->` the audit splits on, so the description is covered too); for `/llms-full.txt` every document after the first `# ` heading whose address line contains `/en/` or `/en.md`-style path, i.e. the English half), `CLAUDE.md` (the `en:audit` bullet mentions the twins)

- [ ] **Step 1: Extend the script** as above; the allow-list is the same (brand, publishers, MPs' names, signers' words).
- [ ] **Step 2: Run** `pnpm en:audit http://localhost:8081` against the build → `checked N pages, M markdown documents and every string of en`, no findings, where M = number of `/en` twins + 2. Fix any Cyrillic the twins leak (a translation missed in a renderer).
- [ ] **Step 3: Commit** — `test(en-audit): the Markdown twins and llms.txt too`.

---

### Task 13: Changelog, documentation, checklist

**Files:**
- Modify: `src/features/about/data/changelog.ts` (one entry, today's date: mk "Секоја јавна страница има Markdown близнак (`.md`) и `llms.txt`; страниците носат структурирани податоци и датум на ажурирање; нова страница „Прашања и одговори“ и три пресметани примери; на /pratenici стојат службените е-адреси на пратениците од отворените податоци на Собранието." + en), `UPDATED` bump, `src/features/about/__tests__/aboutScreen.test.tsx` and `src/features/recipe/__tests__/content.test.ts` (CHANGELOG length 7, first date today), `CLAUDE.md` (bullets: Markdown twins and middleware; `llms*.txt`; JSON-LD from the same metadata; FAQ data module; MP address rule: "the only field taken from the Assembly's dataset, refreshed with `pnpm mps:fetch`"; the `readable` gate; the `UPDATED` rule if not already), `docs/launch-checklist.md` (new section "After launch: machine-readable pages and MP contact", rows, in the order of Task 14: the legal-basis decision on the Assembly's addresses (decided 2026-12-10: public office holders, public data, no enquiry; spec 9.9), migration on preview, preview deploy, import on preview, migration on production, import on production, production deploy, Search Console, Bing Webmaster Tools, OpenAI crawler check (`robots.txt` allows `OAI-SearchBot`/`ChatGPT-User`; `curl -A OAI-SearchBot` on three pages → 200), Rich Results test (found and parses; a FAQ rich result is not expected), the pasted-address check of spec 5.7, each with its proof), `data/mps.sources.md` (already in Task 10)

- [ ] **Step 1: Update the tests** (length 7, first date), run → FAIL; add the entry → PASS.
- [ ] **Step 2: Write the docs** as listed.
- [ ] **Step 3: Full gates** — `pnpm check`; `pnpm export:web && pnpm cls:serve 8081`; `pnpm cls http://localhost:8081` → `worst CLS 0.00`; `pnpm readable http://localhost:8081` → ok; `pnpm en:audit http://localhost:8081` → none; `pnpm export:web` output lists loaders for the same routes as before (no new loader expected).
- [ ] **Step 4: Commit** — `docs: changelog entry, project rules and the checklist for the machine-readable release`.

---

### Task 14: Release (maintainer-gated)

Every step here is run only after the maintainer says so, one at a time.

- [x] **Step 0: Legal basis** — decided by the maintainer on 2026-12-10 (spec 9.9): the members are public office holders and the dataset is public data published by the Assembly; no enquiry to the portal. Task 13 records it in the checklist row.
- [ ] **Step 1: Migration on the preview database** — `DATABASE_URL=<preview> pnpm db:migrate` (the maintainer supplies the string through a `!` command, never in chat). Proof: `\d mps` or the drizzle output lists `email`. The column is nullable, so the live preview code keeps working.
- [ ] **Step 2: Preview deploy** — `pnpm deploy:web` → a preview URL. Proof on it: `curl -si <preview>/recept/3.md | head -5` (200 markdown, `Vary: Accept`); `curl -si <preview>/recept/3 | grep -i '^vary'` (`Accept`); `curl -s -H 'Accept: text/markdown' <preview>/en/prasanja | head -3`; `curl -si <preview>/pregled.md | head -1` (404); `curl -s <preview>/llms-full.txt | wc -c`; `pnpm en:audit <preview>`; `pnpm readable <preview>`; `/pratenici` shows `—` in the email column (no addresses imported yet) and no `mailto:`.
- [ ] **Step 3: Import on the preview** — `DATABASE_URL=<preview> pnpm mps:import` → `120 rows`, `0 deactivated`. Proof: `/pratenici` on the preview shows 120 addresses and "Пиши" links; `curl -s <preview>/api/csv/pratenici | head -2` has the `Е-пошта` column with an address; `curl -s <preview>/pratenici.md | grep -c sobranie.mk` is 120; `pnpm readable <preview> --only=/pratenici,/en/pratenici` → ok (R6).
- [ ] **Step 4: Migration, then import, on the production database** — `DATABASE_URL=<production> pnpm db:migrate`, then `DATABASE_URL=<production> pnpm mps:import` → `120 rows`, `0 deactivated`. The live production code ignores the new column until Step 5.
- [ ] **Step 5: Production deploy** — `pnpm deploy:web:prod`. Proof: the curls of Step 2 against `https://penzija2060.com`; `/pratenici` shows addresses and "Пиши" links; `curl -s https://penzija2060.com/ | grep -c 'application/ld+json'` ≥ 1; `x-vercel-cache` turns `HIT` on a second `.md` request and on a second HTML request with the same `Accept`; `curl -sI -A OAI-SearchBot https://penzija2060.com/recept/3 | head -1` → 200.
- [ ] **Step 5b: Maintainer steps from the checklist** — Search Console, Bing, the OpenAI crawler row, Rich Results, the pasted-address check; record results in `docs/launch-checklist.md` and commit.
- [ ] **Step 6: Push** — `git push`.

---

## Self-review notes (written with the spec open)

- Spec 5.1 → Tasks 1, 2, 3. 5.2 → Task 5. 5.3 → Task 4. 5.4 → Tasks 7, 8, 9, 12. 5.5 → Task 6. 5.6 → Tasks 10, 11. 5.7 → Tasks 13, 14. 5.8 map → all. 5.9 proof → every task's gates plus Task 13. Section 8 decisions → Task 11 (no body in the link), Task 1 (per-module date + hook).
- Names used across tasks: `UPDATED`, `latestUpdated`, `UpdatedLine` (1 → 3, 5, 6, 7); `workedExamples` (4 → 5, 7); `FAQ`, `FaqEntry` (5 → 6, 7); `stepMd` etc. (7 → 8, 9); `renderMarkdown`, `prefersMarkdown`, `markdownPath` (8 → 9 does not use `renderMarkdown`, by design); `MpRow.email`, `seedMp(…email)` (10 → 11); `mailtoHref` (11).
- Review Focus items 1–5 each have a test in Tasks 8, 8, 7, 10/11 and 2/3 respectively.
- External reviews (2026-12-10, spec section 9) folded in: release order (Task 14), `Vary: Accept` on HTML (Task 8), matcher coverage of `.md` 404s (Task 8), `UPDATED` on the new data modules (Tasks 4, 5, 6), the extraction algorithm and RNW fixture (Task 2), `faqAnswer` (Tasks 5, 6, 7), full snapshot coverage (Task 7), `llms-full.txt` in the audit (Task 12), the dataset's missing licence and the privacy sentence (Tasks 10, 11, 13, 14), OpenAI crawler and rich-result expectations (Tasks 13, 14), the mail-link test (Task 11), q=0 and malformed `Accept` (Task 8), the server in a second terminal (Task 2), fetch-script invariants and whitespace (Task 10), the 503 test (Task 9), row associations in extracted text (Tasks 4, 11).
- Proportion: 14 tasks for a 450-line spec; code appears only as test assertions and signatures.
