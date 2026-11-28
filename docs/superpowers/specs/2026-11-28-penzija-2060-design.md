# Пензија 2060: design

Date: 2026-11-28. Status: approved by the maintainer on 2026-11-28, after a builder check whose
questions are answered in the text or marked as the builder's calls. The implementation plan will
be reviewed externally (ChatGPT, DeepSeek) before building starts.
Brainstorm mocks: `.superpowers/brainstorm/35185-1795818804/content/home-v4.html` (home) and
`inner-pages.html` (recipe step, path, allies and MPs, about, after joining). Research:
`docs/research/macedonia-facts.md`, `docs/research/prior-art.md`, the original spec
`docs/research/2026-11-27-ideal-pension-system-spec.md`, source PDFs in `docs/research/sources/`
(26 MB, kept out of git).

## 1. Intent and why

A civic campaign website, Macedonian first, that argues for reforming the Macedonian pension
system and recruits people to make it happen. Started by Mihajlo Simevski (a programmer who works
in Skopje; never "од Скопје"), by name, with an open invitation to a founding group. Not a party,
not a pension company, no money from either.

Why now: the second pillar (the funded 6% of every wage, 217 bn MKD in 647,000 individual
accounts) is being decided in winter 2026/27. Draft laws with multi-funds and lower fee caps are in
the Assembly (Oct 2026); a draft on ENER (22 Nov 2026) deletes Article 120, the article that fixes
the 6%; the Prime Minister (23 Nov 2026) listed pausing, redirecting, making voluntary or
nationalising it as options; the IMF is reviewing it this month and the World Bank has a review
under way. No independent civic voice exists in that debate; the only campaign site, penzija.mk,
belongs to the three pension companies. No official pension calculator exists, and the World Bank
asked for one (PFR, Dec 2024).

Why long-term: a funded pillar is valuable only with time, and dismantling one has been a one-way
door everywhere it happened (Argentina 2008, Hungary 2011, Poland 2014–2021, Russia's freeze since
2014). Macedonia has paid 20 years of transition cost; the first large two-pillar cohorts retire
around 2029–2030. The site's job is to keep the long-term blueprint possible by winning the
short-term fixes.

## 2. Goals, non-goals, anti-goals

Goals:

- One launch, everything at once, as soon as it is done well; no fixed date and no phases
  (maintainer's call, 2026-11-28). Scope: home (calculator first), the ten-step recipe (overview and
  one page per step), the path, allies and MPs, about, the join flow, sources and assumptions, the
  review page, share images, both languages.
- Be the sourced, independent explainer in the winter debate: every number dated and linked.
- First milestones, public on the path page: 1,000 confirmed supporters, 10 organisations signed
  the agreement, 61 of 120 MPs on record, the five "now" demands in the law.
- A calculator anyone can use in a minute, with open assumptions and an open model.

Non-goals (v1):

- Donations or payments. Funding is 0 denars and the about page says so.
- Supporter accounts, comments, forums. A supporter is an email, a number and a consent.
- Online signature collection with legal force. Article 71 signatures are given in person; the
  site recruits and proves support, it does not sign.
- A native app. Web only, built so native can follow (Expo).
- English-first anything. English is a full second language, Macedonian is the default.
- Analytics or third-party scripts of any kind.

Anti-goals (a failure even if it works):

- Mocking. The recipe is dry, never sarcastic; it blames mechanisms, never people or motives.
  Munger is never mentioned. "Ниту еден не бил злонамерен" stays.
- Looking partisan or industry-funded. No party colours, parties listed alphabetically in neutral
  grey and never ranked, no pension-company logos, and the agreement for organisations excludes
  political parties.
- Unsourced numbers, zeros that read as failure, fake urgency, pre-checked boxes, counters that
  include unconfirmed emails.
- Collecting personal data beyond an email. Never ЕМБГ, never a phone number, never the fund a
  person is in.
- Calling the country anything but "Македонија" (English: "Macedonia") in our own text.

## 3. Constraints

- Stack and conventions from Tenderko (`~/Code/tenderko/CLAUDE.md`), updated to **Expo SDK 58**
  (expo 58.1.x, expo-router 58.0.x, React Native 0.88, Unistyles 3.9), Expo Router server
  rendering with loaders and middleware, pnpm, oxlint + oxfmt, lefthook + commitlint, jest, EAS
  Hosting. Self-hosted fonts. No `Intl` for Macedonian numbers.
- Hosting on the free Expo domain `penzija2060.expo.app` for now (checked free 2026-11-27); no
  custom domain yet (`penzija2060.mk`, `.com.mk`, `.com` and the Cyrillic `.мкд` were all free on
  2026-11-27). Deploy from an Expo organisation named after the project rather than the personal
  account, so the project is transferable; **ask the maintainer before creating the organisation or
  deploying** (outward-facing actions).
- Approach B (below): Neon Postgres behind pledges, endorsements, MP positions and milestones.
- **Content authorship:** the builder drafts all content in Macedonian and English from the research
  notes, including the ten step pages (facts, "why", the "instead" rule and countries, draft status,
  sources), the assumptions page, the agreement, the MP letter and the mistakes log. Every fact
  carries its source and date. The maintainer, a native Macedonian speaker, reviews and approves
  every public string before launch; the copy in the mocks is the first draft, not final.
- **Repository and licences:** the repository is public from the first commit. Code under MIT,
  content (text, graphics, the step cards) under CC BY 4.0; the about page links to the repository
  as the proof behind "open model" and the privacy promises. Consequences from day one: secrets only
  in `.env*.local` and EAS environments, fake sample data in the repo (never real supporters,
  endorsements or emails), no real names in fixtures, and the review page's accounts created from
  the CLI, never seeded.
- The site takes the spec's position on retirement age (automatic indexing to life expectancy,
  Denmark's rule), framed as "правила, не политичари", knowing unions oppose any rise.
- Open items (section 11) must be resolved or explicitly deferred before launch.

## 4. Approaches considered

How much of the site is content and how much is live data. All three share the stack.

- **A. Static content, no database.** Everything as typed data files; join posts to a hosted
  mailing-list service; counter updated by hand. Zero operations, but no supporter numbers, no live
  counter, and a third party holds the emails.
- **B. Tenderko-style, Postgres behind everything.** Pledges, endorsements, MP positions and
  milestones in Neon; live counters; email verification; a private review page for approvals.
  Most to build, most capable, nobody but the maintainer sees the emails.
- **C. Static content plus one live path.** As A, with a single API route and table for the pledge.

**Picked: B.** The maintainer's words: "effort is not a problem, think long term". The pledge
counter, the organisation wall, the MP table and the milestone statuses will all change weekly
once the campaign runs; editing data files for each is fine for one person for one month and wrong
for a founding group for ten years. The editorial content (the recipe, assumptions, sources, the
mistakes log) still lives in the repo as typed data, because it is versioned, reviewed and rarely
changes.

## 5. Name, voice and framing (decided)

- **Name: Пензија 2060.** The year today's 30-year-olds retire at 64 and the World Bank projects
  about one contributor per pensioner. Rejected: "Моја пензија" (PIOM's service "Мој стаж, моја
  пензија"; mojapenzija.com taken), "Твоја пензија" (echoes the coalition name "Твоја Македонија"),
  three-word variants (too long for a hashtag or sticker).
- **Voice:** the site speaks as "we" (нашата пензија, нашите пари); the calculator speaks as "me"
  (Мојата пензија во 2060). Short sentences, numbers with sources, never a claim without one
  (Камен's "Така / Не така" rule).
- **Two horizons.** "Сега" (winter 2026/27, while the laws are open): the 6% written into law,
  transfers on payday, a hard fee cap with zero entry fee, lifecycle funds by cohort, a public
  calculator. "Потоа" (2027–2035, "the window closes around 2035" per Finance Think): the spec's
  blueprint. The blueprint is the spine; the recipe is the story.
- **The recipe:** "Десет начини да се уништи пензиски систем. Македонија ги направи девет." Ten
  steps, nine marked "Направено" with a dated source, the tenth "Уште не" ("Посегни по сметките во
  криза"). Final wording of the ten titles is in the home mock; step 1 is "Намали ги придонесите,
  но не и ветувањата" (the 2009–10 cut happened in a crisis, so no claim about good years).
- **Headline:** "Твојата пензија се одлучува оваа зима. Не во 2060." with "оваа зима" marked and
  "Не во 2060." set large in the display face. The second sentence is the "now" layer and will be
  rewritten as the roadmap moves. Lead paragraph as in the mock. A dated kicker above it ("Нацрт-
  закон на ЕНЕР · 22.11.2026 · расправа отворена"), updated with the live deadline.

## 6. Visual system (decided)

Камен (Tenderko's system) adapted, not copied. Tokens in `src/theme/theme.ts`:

- Colours: ground `#F4F4F2`, card white, line `#E3E3DF`, soft `#EBEBE7`, ink `#1F2328`, body
  `#44494F`, muted `#565B62`, faint `#9A9EA4`, primary slate `#3D4754` (buttons, links, the dark
  band), hover `#2F3742`. Tones with one meaning each: **oxblood** `#8E1F23` / surface `#F4E3E3` =
  a step that was taken, a demand with no progress; **copper** `#B0662E` / ink `#7A4114` / surface
  `#F5E6D9` = "now", in draft, partial; **teal** `#1F8A6A` / ink `#13664E` / surface `#DFF2EC` =
  2060, the blueprint, done, good; neutral `#EBEBE7` / `#44494F` = proposal, no reply. Highlighter
  mark `#F0D9C2`. Nothing else saturated.
- Type: **Onest** for everything including hero and card figures (not mono), weights 400–800;
  **JetBrains Mono** only for sources, dates and figures inside tables; **Unbounded** 900 only for
  the brand number ("2060" in the wordmark, the big "Не во 2060.", the ghost year, the supporter
  number, the 9/10 score). Scale (xs / md / lg): display 40/52/64 → in the side-by-side hero the
  sentence is 48 and the display line 88 (60 on phones); h1 34/44/52; h2 26/32/36; h3 20/24; lead
  17/19; body 16/25; caption 14/20; small 13/18; micro 12/16. Headings weight 800, letter-spacing
  −0.02 to −0.025em.
- Spacing scale 4/8/12/16/24/32/48/64; column max 1240, gutters 16/24/32; sections 96 apart on
  desktop, 72 tablet, 56 phone; section title to content 32; inside cards 16–24; between cards 16.
  Rule: the gap between two things is larger than any gap inside them.
- Components: pill buttons min 50px (primary slate, secondary white with line, onDark white with
  slate text); nav links min 44px, wrapping on phones; chips 26px with tone surface and ink, always
  carrying a text label (severity never by colour alone); cards radius 20, panels 24, band 28;
  footer links wrap.
- Hero: side-by-side on desktop (copy left, calculator right with inputs above results), stacked
  below 1024px. A faint "2060" ghost (`#EAEAE6`, Unbounded, ~400px) top right behind the hero,
  cropped by the hero's edge, 280px on tablet, 180px and lighter on phones. One-time entrance: the
  highlighter draws itself under "оваа зима" 500 ms after load, the three hero blocks rise in with
  120 ms stagger; nothing loops; respect `prefers-reduced-motion`.
- Fonts self-hosted (`pnpm fonts` from Fontsource, as Tenderko) with Macedonian Cyrillic subsets.
- Share images per recipe step and a default OG image, in the same tokens and fonts.
- Dark used only for the founding-group band and the slate card on the about page. The maintainer
  does not want a dark hero.

## 7. Pages, routes and content (decided)

Macedonian slugs, server-rendered, indexable unless noted. Every page has `generateMetadata`
(title, description, OG image) and sets its tab title during client navigation.

| Route | Page |
|---|---|
| `/` | Home: kicker, headline, lead, calculator panel with join form, data strip, the ten steps, Сега/Потоа, allies tiles, founding-group band, footer. |
| `/presmetaj` | The calculator in full: inputs, results, every assumption with its source, link to the open model, shareable URL. |
| `/recept` | The ten steps as an overview (the home section, with intro). |
| `/recept/[n]` (1–10) | One step: step nav, title, definition, "Македонија денес" fact table with sources, "Зошто е ова чекор кон уништување", personal cost from the visitor's calculator values, "Наместо тоа" with the rule, the countries, the status chip against the government's draft, share card. |
| `/patot` | Two lanes of milestones with status, progress and dates; the Article 71 procedure as five cards with article numbers; "what you can do now". |
| `/sojuznici` | The five-sentence agreement, two sign buttons (organisation, expert), the organisation wall (ten dashed slots until filled), named experts with date, verification policy. |
| `/pratenici` | Tally (за / против или делумно / без одговор), party filter (alphabetical, neutral), table of 120 MPs with position, date and source; "Прашај го твојот пратеник" with template letter and the 46 contact offices (data from pratenici.mk / opendata.sobranie.mk). CSV download. |
| `/za-nas` | Story of self, funding (0 denars, publish-before-spend promise), email policy, mistakes log, founding-group ask, licence (CC BY 4.0), contact. Anchors `#greska`, `#finansii`. |
| `/izvori` | Every source used anywhere on the site: title, publisher, URL, date checked, which pages cite it. |
| `/privatnost` | Privacy: what is stored (email, consent, number, timestamps), no analytics, no third parties, one-click delete. |
| `/potvrdi?t=…` | Email confirmation endpoint; on success redirects to `/dobredojde`. |
| `/dobredojde` | "Ти си поддржувач број N": the number large, next steps ranked (ask your MP, share your number, Viber, check your fund). |
| `/odjavi?t=…` | Unsubscribe / delete, one click, confirmation page. |
| `/pregled`, `/pregled/*` | Private review page (noindex): approve organisations and experts, record MP positions and letters, update milestone statuses, see pledge counts. Accounts as in Tenderko (PBKDF2, HttpOnly session cookie, lockout after 5 failures). |
| `/api/pledge` (POST), `/api/endorse` (POST), `/api/review/*` (POST), `/api/csv/pratenici`, `/api/og/[key]` | API routes. |

Content model:

- **Editorial content lives in the repo as typed data** with per-language text (`LocalizedText`,
  as Big Three's plan data): the ten steps (title, definition, facts with values and sources, why,
  the "instead" rule, countries, draft status), assumptions, the agreement text, the MP letter
  template, the mistakes log (dated entries), the sources registry. Screens read it through hooks,
  never by importing the data directly.
- **Live data lives in Postgres** (Drizzle schema, Neon, migrations in `drizzle/`):
  - `supporters`: id, email (lower-cased, unique), token_hash, status (pending / confirmed /
    deleted), number (assigned at confirmation, sequential, never reused), source page, consent
    version, created_at, confirmed_at, deleted_at. The public count is `confirmed`.
  - `endorsements`: id, kind (organisation / person), name, slug, title or sector, website, logo
    asset key, quote, status (pending / approved / rejected), signed_at, verified_how, verified_by,
    public. Political parties are refused at the review step.
  - `mps` and `mp_positions`: mp id (from opendata.sobranie.mk), name, party, constituency; position
    (for / against / partial / no_reply), date, source URL, note, letter_sent_at. History kept.
  - `roadmap_items`: one table for everything the review page updates weekly. `kind` =
    `milestone` (the numbered items on `/patot`; status done / current / next / later, with
    target, progress, date) or `demand` (the five "Сега" demands and six "Потоа" items on the home
    page and `/patot`; status none / draft / partial / here for "Сега", proposal for "Потоа").
    Each has lane, order, title and text per language, source URL, updated_at. Statuses map to
    tones: none = oxblood, draft and partial = copper, here and done = teal, proposal = neutral.
    *Builder-check call: the mocks had these in two places; one table, two kinds.*
  - `review_accounts`, `review_sessions` as Tenderko.
- **Counts on the home page** (supporters, organisations, MPs) come from the loader and are in the
  server HTML; the calculator's default result is server-rendered too, so the hero is never empty.
- **Zero and small-number states** (anti-goal: zeros that read as failure). Below 100 confirmed
  supporters, the data strip and the allies tile show the target framing, "N од првите 100", not a
  bare count; from 100 they show the count. The hero always shows "Ти би бил поддржувач #N+1", and
  "#1" is fine. Organisations: ten dashed slots until filled. MPs: "0 од 120, прашај го твојот"
  with the letter date, never a bare zero. `/patot` progress bars show "N од target" from day one.
  *Builder-check call.*
- **English is reachable by URL.** Macedonian at the root, English under `/en/...` (same slugs),
  so an English link previews in English for the IMF, World Bank and foreign-expert readers the
  "Потоа" layer is partly for. `generateMetadata`, share cards and the sitemap exist per language;
  the language toggle switches between the two trees and remembers the choice. This is a
  departure from Tenderko's client-side toggle, chosen because retrofitting it touches every
  route. *Builder-check call.*

## 8. Calculator (decided)

- Pure, tested TypeScript module (`features/calculator/model.ts`), no UI dependencies; the same
  code renders on the server with defaults and in the browser on input. The model and its
  assumptions file are published (CC BY / open source).
- Inputs: age (20–63), gross monthly salary (MKD), presets for the minimum base (34,570), the
  average wage (72,500) and 120,000. Values persist in the URL (`?vozrast=30&plata=72500`) and in
  localStorage, so step pages can show the visitor's own cost.
- Model, in real terms (today's denars), monthly compounding to age 64, contribution 6% of gross,
  salary constant in real terms (conservative; stated):
  - Today: 65% domestic government bonds at 1.0% real, 30% foreign funds at 5.0% real, 5% deposits
    at 0.5%; asset fee 0.36%/yr; entry fee 1.70% of each contribution.
  - Пензија 2060: equity share 90% to age 40, then −2.2 pp per year to 35% at 65 (the spec's glide
    path); global equities 5.0% real, global bonds 1.5% real; asset fee 0.15%; entry fee 0.
  - Pay-out: balance ÷ 193 months (about 16 years of pooled pay-out at 1% real).
  - Shown: monthly pension from the second pillar under each, the monthly difference, what the
    entry fee alone costs, and the line that the first pillar is identical in both and excluded.
- **Per-step personal cost** on `/recept/[n]` is optional and derived only from the existing model
  by holding everything else constant, never from new assumptions: step 3 = entry fee (today's model
  with and without the 1.70%); steps 4 and 5 together = allocation (today's fees with today's
  allocation vs the lifecycle allocation); step 6 = transfer delay (each contribution invested 1.75
  months late at today's return; the delay is sourced to the State Audit Office). Steps 1, 2, 7, 8,
  9 and 10 show no personal number; their cost is systemic and is stated in words with a source.
  Adding a per-step number later is a mistakes-log entry with its assumption. *Builder-check call.*
- Every assumption appears under the result ("Претпоставки и извори") and in full on `/presmetaj`
  with its source (MAPAS 31.12.2025 allocation, MAPAS fee tables, the spec's glide path). Return
  assumptions are the builder's to document, not to change silently; changing one is a mistakes-log
  entry.
- Macedonian number formatting (1.247 / 12,5%) via the shared `useFormat`, never `Intl`.

## 9. Join flow and email (decided)

- Double opt-in. `POST /api/pledge` stores a pending row and sends one email with one link. The
  number is assigned on confirmation, so the public count never includes unconfirmed addresses.
  Before confirmation the UI says "Провери ја е-поштата"; it never shows a number.
- Email provider: **Resend**, as Split Scan uses it (`lib/auth.ts` there: `RESEND_API_KEY`,
  `RESEND_FROM_EMAIL`), behind one small `sendEmail` interface so the provider can change without
  touching the flow. Credentials in EAS environment variables, Macedonian and English templates.
  Newsletters later use the same provider; v1 sends only confirmation and deletion emails.
- **Sender domain: decided at launch, not now** (maintainer's call, 2026-11-28). Development and
  the preview deploy use Resend's test sender `onboarding@resend.dev`, which delivers only to the
  Resend account owner's own address; that is enough to build and test the flow end to end. The
  site stays on `penzija2060.expo.app`. Before the public launch the maintainer picks one of:
  a cheap domain used only for mail (penzija2060.com was free on 2026-11-27; the Resend free plan
  allows one domain), a project mailbox on a provider that verifies single senders (Brevo or
  SendGrid), or something else. Never a split-scan.app sender.
- Rate limits on `/api/pledge` and `/api/endorse`: per address (pending rows per email per day) and
  per client, keyed by a salted hash of the IP with a daily-rotating salt and a one-hour TTL, in a
  small Postgres table (EAS Hosting workers are stateless, so there is nowhere else to keep it).
  The privacy page discloses this in one line. Plus an Origin check (as Tenderko's review API) and
  a honeypot field; no CAPTCHA. *Builder-check call: Tenderko has no rate limiter; this is new.*
- `/potvrdi` and `/odjavi` are API routes (page loaders cannot redirect or set a status). `/odjavi`
  shows a page with one confirm button that POSTs, so link scanners in mail clients cannot delete
  a supporter by prefetching. Deletion removes the email and keeps the number as a tombstone so
  numbers stay stable.
- Supporter share card ("#1.248 · Пензија 2060") is rendered in the browser with canvas from a
  pre-rendered background, because EAS Hosting cannot run satori/resvg at request time. Step cards
  and the default OG image are pre-rendered in Node (`pnpm share:render`, as Tenderko) and
  committed or stored.
- Viber: a plain link to the community, set in config; shown but not required.

## 10. Build, quality and operations

- Scaffold with Expo SDK 58 following Big Three's and Tenderko's CLAUDE.md rules (bootstrap import
  in every route, `+html.tsx` rendering `headNodes`/`bodyNodes` and server Unistyles, no RN
  `StyleSheet`, no hardcoded colours, `T[]`, no `!`, `export default function`). Write this
  project's own CLAUDE.md from those, plus the content rules in section 2.
- Tests: calculator model (known values, monotonicity, fee effect), number formatting, pledge state
  machine, milestone and MP tally logic, SQL on PGlite for repository functions (Tenderko pattern).
  `pnpm check` = lint, format check, typecheck, tests. CI on pull requests only (Actions minutes).
- Accessibility: WCAG AA contrast on every tone pairing (copper ink on copper surface, teal ink on
  teal surface are already AA); labels on inputs and sliders; headings in order; decorative ghost
  and animations `aria-hidden` / reduced-motion aware; chips always carry text.
- Privacy page makes promises the code must keep (as Tenderko): no analytics, no third-party
  requests except the email provider's API from the server, no personal data beyond email.
- Deploy: `pnpm deploy:web` (preview) and `pnpm deploy:web:prod` with the `production` EAS
  environment holding `DATABASE_URL` and the email key. Ask before `eas init`, creating the
  organisation, and the first deploy.
- Keep `docs/research/sources/` out of git (26 MB); reference the URLs in `/izvori`.

## 11. Open items

Theirs (the maintainer's):

1. The production email sender (section 9): launch-blocking for the public join flow, not for the
   build. Deferred by the maintainer on 2026-11-28.
2. The real ENER comment deadline for the draft of 22.11.2026 (the kicker and milestone 3 need it).
3. The exact wording of the five agreement sentences and the MP letter (first drafts are in the
   mocks).
4. The public contact address (a project address, not a personal one).
5. Where the maintainer is from, if the about page should say it at all ("работи во Скопје" is
   decided).

Before launch, not blocking the build:

6. Trademark search at the State Office of Industrial Property; Instagram/TikTok/Facebook handles.
7. Whether the Law on Referendum (81/2005) was amended after 2005 and which body keeps the voter
   register today (likely ДИК), before the Article 71 cards go public.
8. Which MP list and constituency data to import (pratenici.mk / opendata.sobranie.mk).

## 12. Left to the builder

- Exact Drizzle schema, indexes and migrations; repository function shapes; how the review page is
  organised (queue vs. tabs).
- Email provider choice and template HTML; rate-limit implementation.
- How share images are stored (committed under `public/` vs. R2) and the canvas rendering of the
  supporter card.
- Component breakdown under `src/components/ui`, `src/components/layout`,
  `src/features/<domain>/components`; which Tenderko components to port as they are (Page, Text,
  Heading, Button, Chip, LanguageToggle, Grid, SiteHeader, SiteFooter, DocumentTitle, useFormat).
- Font subsetting and the `pnpm fonts` script.
- Test fixtures and PGlite setup.
- Phone layout details not shown in the mocks (nav collapsing beyond wrapping, table scrolling).

## 13. Amendments after external review (2026-11-28)

The implementation plan was reviewed by ChatGPT and DeepSeek; the maintainer asked for each point to be checked rather than accepted. These amendments override the earlier sections where they differ.

1. **Confirmation is a page, not a link that confirms.** The email links to `/potvrdi?t=…`, which only renders a page with one button; the button POSTs to `/api/potvrdi`, and only that POST confirms. Reason: mail security scanners fetch links before the recipient does, which would confirm pledges nobody confirmed.
2. **Two tokens, with expiry.** A confirm token (hashed, 7-day expiry stored in `confirm_expires_at`, replaced by any resend so the older link stops working) and a manage token issued on confirmation (hashed) for the welcome page and deletion. Every email carries the manage link.
3. **Supporter numbers: unique and increasing, not guaranteed gapless.** A Postgres sequence assigns them in the single UPDATE that confirms; a rolled-back transaction can leave a gap. The public count is the number of confirmed supporters; "Ти би бил #N" is one more than the last number ever assigned, never count + 1. Deletion retires the number.
4. **Deletion and rejoining.** Deletion removes the email and its HMAC; the row keeps only its number, as a retired number. The same person may join again and receives a new number. The earlier "no second row" wording for deleted emails is withdrawn.
5. **Fail closed in production.** With no `DATABASE_URL` the site answers 503; with no email key the join form is replaced by an "unavailable" notice. Sample data and console-logged emails exist only outside production, and a logged email never contains a token.
6. **Review page.** `login` and `logout` are actions of `POST /api/review`; sessions are random tokens stored hashed with a 30-day HttpOnly, SameSite=Lax, Secure cookie; no cookie secret exists.
7. **No stored language preference.** The URL is the choice; the toggle navigates to the counterpart URL and keeps the query string and hash. Section 7's "remembers the choice" is withdrawn.
8. **URL inputs win.** On `/presmetaj` a shared link's inputs are never overwritten by the visitor's stored inputs.
9. **MP positions in four categories** (за, против, делумно, без одговор), never merged; every position except "no reply" needs a source URL and a date; the history of positions is kept.
10. **Endorsements** require the submitter's consent to publish the name, title, website and quote, and a recorded verification method before approval.
11. **Privacy page** names both outbound destinations (Neon, Frankfurt; Resend) and states retention: pending pledges 7 days, confirmed until deletion, the retired number indefinitely, rate-limit keys one hour, review sessions 30 days.
12. **Rate limiting** keys on `cf-connecting-ip` only, uses HMACs for email keys, and cleans up expired rows.
13. **Share images** are pre-rendered PNGs under `public/share/`; the `/api/og/[key]` route in section 7 is withdrawn.
14. **Calculator figures.** The mocks' "20.700" and "≈ 89.000" were placeholders. The model as specified in section 8 gives, for a 30-year-old on 72,500 MKD, about 12,500 today and about 17,900 under the blueprint (+44%), and an entry-fee cost of about 41,700 MKD. The calculator's result is labelled an illustrative monthly amount, not a forecast.
15. **The confirmation link is the durable entry.** Pressing the confirm button again on an already-confirmed pledge re-issues the manage token and shows the welcome page with the same number, so the one email a supporter receives always leads to "see my number" and "delete my pledge". Section 13.2's "every email carries the manage link" is replaced by this.
16. **Two secrets, two jobs.** `EMAIL_HMAC_KEY` makes one address one row and never rotates; `RATE_LIMIT_SALT` keys the rate limiter and may rotate. In production the site refuses to start without either (503), as without the database.
17. **Retention has a mechanism.** Pending pledges are deleted automatically 7 days after the last confirmation email; rate-limit rows live up to a day (the per-address window is a day); the privacy page says so.
18. **Private pages are never cached**: `/pregled`, `/potvrdi`, `/dobredojde`, `/odjavi` and their English twins are served with `Cache-Control: no-store`, set through the router configuration (a loader cannot set page headers).
19. **Two deployment environments**, `preview` (a Neon preview branch, the test email sender) and `production`, because the build always runs as production and the site fails closed without its variables.
20. **Every write route checks the request's Origin** (`/api/pledge`, `/api/endorse`, `/api/potvrdi`, `/api/odjavi`, `/api/review`), as section 9 intended.
