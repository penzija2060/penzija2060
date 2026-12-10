# Пензија 2060: machine-readable pages and writing to an MP — design

Date: 2026-12-10. Status: approved by the maintainer on 2026-12-10 after a builder check; the two open questions it raised are decided in section 8; amended on 2026-12-10 after two external reviews (section 9, which overrides the earlier sections where they differ). The maintainer reviews
this document externally (ChatGPT, DeepSeek), then a final review (Claude Fable), then the
implementation plan is written and executed. Supersedes nothing; it extends the launch design
(`2026-11-28-penzija-2060-design.md`, whose rules stay in force) and `CLAUDE.md`.

This document is written to stand alone: a reader who has not seen the repository or the earlier
conversation should be able to judge it. Repository facts it relies on are stated, not assumed.

## 1. Intent and why

penzija2060.com is a civic campaign site (Macedonian first, English under `/en/`) about the reform
of the Macedonian pension system, live since 2026-12-06. Two things the maintainer wants next:

1. **A person pastes a page address into ChatGPT, Claude or Gemini and gets a correct, sourced
   answer.** Today the pages are server-rendered HTML, so the fetchers of those tools do read
   them, but the text they extract is worse than it should be: the menu and the step strip come
   first, figures lose the row they belong to, sources appear as names without their addresses,
   and the one question people ask most ("how much do I lose?") is answered only by JavaScript,
   which no fetcher runs. Nothing on the site is written in the shape of a question.
2. **A visitor on `/pratenici` writes to their MP without copying three things by hand.** The
   Assembly publishes an official email address for every one of the 120 members, as open data,
   under the same identifiers the site already uses; the site has a template letter, but no
   address.

Why now: the comment period on the ENER draft closed on 2026-12-10, the law moves to the Assembly
this winter, and the people who will ask a chatbot about it are asking now. The site is new, so
being readable by machines is also how it gets found at all.

### How the three tools read a pasted address (the facts the design rests on)

- **ChatGPT** fetches the address with its own agent (`ChatGPT-User`), converts the HTML to plain
  text and answers from that text, often after truncating it to a few thousand words.
- **Claude** does the same with its own fetcher and similar limits.
- **Gemini** usually does not fetch. It answers from Google's index, so a page Google has not
  indexed does not exist for it. Registration in Google Search Console is therefore part of this
  work, as a maintainer step.
- None of the three run JavaScript. None ask for Markdown by default; the fetched address receives
  whatever the server answers for `text/html`. Serving Markdown is a second channel, for the
  person who wants a clean copy, for the single-file "ask me anything" case, and for the fetchers
  that have started to ask for it (the `Accept: text/markdown` convention several documentation
  sites now honour).

So the HTML has to be right first; Markdown is second; structured data (JSON-LD) serves the Google
path, which is Gemini's and ordinary search's.

## 2. Goals, non-goals, anti-goals

**Goals**

- G1. A fetcher that strips any public page to text gets the page's title and its key facts in the
  first few hundred characters, every figure with its label, every source with its address and its
  date, and no navigation noise before the content.
- G2. The questions people ask are on the site, as questions, with short sourced answers: a FAQ
  page in both languages.
- G3. The calculator's answer exists without JavaScript: a static table of worked cases.
- G4. Every public page has a Markdown twin (`<path>.md`, and `Accept: text/markdown`) and the
  site has `llms.txt` and `llms-full.txt`.
- G5. Pages carry JSON-LD that Google understands (Organization, WebSite, FAQPage, Article).
- G6. Every active MP's official address is on `/pratenici`, visible as text and as a link that
  opens the visitor's own mail program with the template letter prefilled; the CSV download has the
  address too. The source dataset and its date are cited on the page.
- G7. Nothing new runs in the visitor's browser from anyone but us. The privacy page stays true
  word for word.

**Non-goals**

- Buttons that open ChatGPT, Claude or Gemini from our pages. The maintainer decided against
  endorsing products; the visitor brings their own tool.
- A chat widget, an embedded assistant, an API of our own for models, an MCP server.
- Sending email from our server on a visitor's behalf. The letter leaves from the visitor's own
  mail program; our server sees nothing.
- MP phone numbers, office addresses or hours. Only the official email, from the Assembly's open
  data. (The 46 constituency contact offices stay a link to pratenici.mk, as today.)
- Analytics of any kind, including whether anyone fetches the Markdown.

**Anti-goals (a failure even if it works)**

- Changing what a sentence claims while re-shaping it. The content review of 2026-12-06 stands;
  this work moves and marks text, it does not rewrite claims, except in the new FAQ, which the
  maintainer reviews like every public string.
- A Markdown twin that disagrees with the HTML page (a number, a date, a source) because it is
  rendered from different data. Both are rendered from the same typed data and the same loaders.
- Any layout shift on the HTML pages (`pnpm cls` must stay 0.00), or a drop below WCAG AA.
- A row in `data/mps.csv` or the database that is not from the Assembly's dataset: no address is
  typed by hand, guessed from the pattern, or taken from a party site.

## 3. Constraints (from the project rules; stated here so the document stands alone)

- Expo SDK 58 + Expo Router, `web.output: "server"`, served by Vercel (function in Frankfurt);
  Neon Postgres through Drizzle; Unistyles 3; pnpm 11; Jest with an `app` and a `db` project.
  Every route module starts with `import "@/bootstrap";`; a route declares its own `loader`.
- The content (ten recipe steps, sources registry, assumptions, letter, changelog, roadmap seed) is
  typed data in `src/features/*/data/*.ts`, in both languages (`LocalizedText = { mk, en }`).
  Every number has a source id in `src/features/sources/data/sources.ts` (title, short citation,
  URL, publisher, date checked).
- Live data (supporter count, MP positions, roadmap statuses, endorsements) comes from Neon through
  loaders; a request path may make at most `SUBREQUEST_BUDGET = 7` database statements and sends,
  guarded by `src/lib/__tests__/subrequests.db.test.ts`. Production fails closed (503) without
  the database.
- Privacy page promises: no analytics, no third-party scripts, fonts on our domain, no request
  leaves it except to Neon and Resend. The site stores no personal data beyond a supporter's email.
- The country is "Македонија" / "Macedonia" in our own text. The recipe blames mechanisms, never
  people. Parties are listed alphabetically in neutral grey.
- `pnpm check` (lint, format, typecheck, tests) before anything is done; `pnpm cls <origin>` 0.00
  on every route before a UI task is done; `pnpm en:audit <origin>` finds no Cyrillic on `/en`.
- `robots.txt` allows every crawler (`User-agent: *`) and disallows only the private pages and
  `/api/`; DNS points directly at Vercel (no Cloudflare proxy, so no bot blocking in front of us).
  Both stay as they are.

## 4. Approaches considered

**A. Tune the HTML only.** Heading order, figures as real rows, sources as links, a FAQ, worked
examples, JSON-LD. Cheapest; covers the pasted-URL case. Leaves no clean copy for the person
whose fetcher truncated, no single file for the whole site, and nothing for fetchers that ask for
Markdown.

**B. Markdown twins only.** Every page at `<path>.md` and under `Accept: text/markdown`, plus
`llms-full.txt`; HTML unchanged. Clean, but the pasted normal address still gets the HTML, so the
main case is no better than today.

**C. Both, HTML first (chosen).** A, then B on top, because B costs one renderer over data that is
already typed, and A is what the pasted address actually receives. JSON-LD third, for the Google
path. The maintainer chose C on 2026-12-10.

For the MP address: **text only**, or **text plus a prefilled mail link (chosen)**. The link costs
nothing on the server and spares the visitor three copy-pastes; the visible text serves webmail
users and anyone who wants to check the address.

## 5. The design

### 5.1 Readable HTML (G1)

What a fetcher receives is the server HTML stripped of tags, in document order. The changes:

- **Content before chrome in the text order.** The site header (brand, menu, language toggle) and
  the step strip must come after the page's `h1` and lead in the extracted text, or be marked so
  that extractors drop them. The builder decides the mechanism; the test is the reading, not the
  code (see 5.9). Landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`) are the first candidate:
  the common extractors (Readability and its descendants, which is what these fetchers use) drop
  `nav`, `header` and `footer` and keep `main`. Expo/React Native Web renders `View` as `div`;
  `role="banner"`, `role="navigation"`, `role="main"`, `role="contentinfo"` give the same
  semantics where an element cannot be used, and extractors read them. The visible layout does not
  change.
- **Figures keep their row.** A fact row renders label and value so that the stripped text reads
  `Label: value` on one line. Today label and value are two `Text` nodes in a `View`; stripped,
  they can run together with the next row. The fix is semantic, not visual: a real `<table>` with
  `<tr><th>label</th><td>value</td></tr>` is the builder's first candidate (React Native Web
  renders `View role="table"` as a `div`, not a `table`; the builder checks whether the step
  table, the MP table and the assumptions table can be real tables without layout shift or uses a
  separator the extractor keeps, such as a visually-hidden ":" or " — " between label and value).
- **Sources carry their address.** Wherever a source is cited (fact rows, summaries, the sources
  page, the assumptions) the extracted text includes the source's URL and its date. On the page this
  is a link to `/izvori#<id>` today; it stays. The sources page today shows only the host of a
  source's address (`displayHost`), a link and a copy button; it changes to show the full address
  as text, with the date checked (new work, not current behaviour). For fact rows the builder adds the external URL in a way the extractor
  keeps (a link's `href` is not text; the address itself, or the `/izvori` anchor plus the
  address on that page, is).
- **Dates visible.** Every page shows its "ажурирано" / "updated" date in the text. Models prefer
  the newer page on a live matter. The source of that date, decided by the maintainer on 2026-12-10: today only `/patot` (from the database) and `/privatnost` (a constant) have one, and the
  changelog is a log of corrections, not of edits (the content commit of 2026-12-10 has no entry),
  so "latest changelog date" would understate. Instead, one `updated` constant per
  content module (`steps.ts`, `faq.ts`, `assumptions.ts`, `home.ts`, …), a page shows the latest of
  the modules it renders, and a pre-commit check (Lefthook already runs there) fails when a file
  under `src/features/*/data/` is in the commit and its module's `updated` is not today. JSON-LD's
  `dateModified` (5.5) uses the same value.
- **The key fact first.** On the home page the headline, the kicker (the ENER draft and the comment
  deadline) and the five demands precede the calculator panel in the text order, as they already do
  visually. On a step page: title, definition, the "Македонија денес" facts, then the rest.

### 5.2 The FAQ page (G2)

A new public page, `/prasanja` and `/en/prasanja` ("Прашања и одговори" / "Questions and
answers"), in the footer and linked from the home page's bottom and from `/za-nas`. Its content is
typed data, `src/features/faq/data/faq.ts`: an ordered list of `{ id, question, answer, sourceIds }`
in both languages, 12 to 16 entries. Every answer is two to five sentences, states the number with
its date, and cites one or more sources from the registry; the sources are listed under the
answer as on other pages. The questions are written the way people type them, for example:

- Што е вториот пензиски столб и колку од платата оди таму?
- Што значи бришењето на член 120 од Законот за ПИО?
- Кога стапува во сила новиот закон и до кога можеа да се даваат коментари?
- Колку ќе изгубам ако 6% престанат да се уплатуваат на мојата сметка? (points to the worked
  examples and the calculator, with one number from the table)
- Кои се петте барања на иницијативата „Сега"?
- Кој стои зад Пензија 2060 и кој ја финансира?
- Што можам да направам јас? (join, write to the MP, the citizens' initiative in reserve)
- Во кој фонд сум и како да проверам?
- Што е влезна провизија и колку е денес?
- Дали иницијативата е за или против вториот столб? (for a funded pillar with the rules fixed in
  law; the blueprint for 2060)

The builder drafts the list from the existing content (the steps, the demands, the kicker, the
roadmap) and from the questions the maintainer has been asked; the maintainer reviews every string
before it ships, as with all public copy. Each entry is also an `id` so a question can be linked
(`/prasanja#clen-120`). The page is in `SITEMAP_PATHS`, has a share image (the default card), and
carries FAQPage JSON-LD (5.5).

### 5.3 Worked examples (G3)

A static table, server-rendered from `compare()` in `src/features/calculator/model.ts` for fixed
inputs, on `/presmetaj` below the calculator and on the FAQ answer about losses. Three or four
rows, for example age 25, 35 and 45 at the average salary preset, and age 30 at the minimum wage
preset, each with: today's rules, the 2060 blueprint, the difference per month. The inputs come from
`PRESETS` and named ages, so the table changes when the presets or the model change, never by hand.
Under the table, one sentence pointing to the assumptions (`/presmetaj#pretpostavki` or wherever
`ASSUMPTIONS` renders) and their date. Numbers are formatted through the existing `useFormat()`
(never `Intl` for Macedonian). The table is plain text on the server: no stored inputs, no
hydration, so nothing in it can shift.

### 5.4 Markdown twins, `llms.txt`, `llms-full.txt` (G4)

**Addresses.** Every path in `SITEMAP_PATHS`, in both languages, answers:

- at `<path>.md` (`/recept/3.md`, `/en/recept/3.md`, `/.md` is not used: the home page's twin is
  `/index.md` and `/en/index.md`), always Markdown;
- at `<path>` when the request's `Accept` header prefers `text/markdown` over `text/html` (a
  q-value comparison, not a substring check: a browser that lists both with HTML first still gets
  HTML);
- `Content-Type: text/markdown; charset=utf-8` and `Cache-Control: public, s-maxage=3600` set by
  the middleware itself (a `Response` a middleware returns bypasses `beforeHTMLResponse` and
  `pageHeaders`, so the HTML pages' mechanism does not reach it), `Vary: Accept` on every twin
  and, because the same address answers two representations, on every HTML page too (set in
  `beforeHTMLResponse` in the Vercel entry; see 9.2).
  The HTML page's `<head>` gets `<link rel="alternate" type="text/markdown" href="/recept/3.md">`.
  No HTTP `Link` header: there is no per-request place to set one in this stack without wrapping
  the Vercel entry, and the `<head>` link is what the tools that look for a Markdown alternate
  read (builder check, 2026-12-10).
- Private pages (`/pregled`, `/potvrdi`, `/dobredojde`, `/odjavi`) and `/api/*` have no twin; a
  `.md` request for them is a 404.

**Where it runs.** One server middleware in `src/app/+middleware.ts` (Expo's `MiddlewareFunction`;
today it matches only `/recept/[n]` for the 404 of non-steps, and it keeps doing that). It gains a
second job: if the path ends in `.md` or `Accept` prefers Markdown, and the path without the suffix
is a public page, answer the Markdown; otherwise pass through. The matcher widens to the public
page patterns. This avoids the question whether Expo Router accepts a dot inside a dynamic
segment in a file name (`[n].md+api.ts`), which the builder need not test. `llms.txt` and
`llms-full.txt` are plain API routes (`src/app/llms.txt+api.ts`, `src/app/llms-full.txt+api.ts`),
like `robots.txt+api.ts`.

**The renderer.** `src/lib/markdown/` renders a page's Markdown from the same data and the same
loader result the HTML page uses: one function per page kind (`stepMarkdown(step, language)`,
`homeMarkdown(loaderData, language)`, …), sharing small helpers (heading, table, footnotes). The
pages that need the database (home: counts; `/patot`: roadmap statuses; `/pratenici`: positions;
`/sojuznici`: endorsements) call the existing loader functions from `src/features/<domain>/loader.ts`,
so the Markdown costs the same statements as the page and stays inside the subrequest budget (each
twin is added to `subrequests.db.test.ts`). Without a database in production the twin answers 503
like the page. "Same data" means the same repository functions and the same typed data; it does
not require the same loader *call*: `llms-full.txt` (below) uses the repository functions directly,
with one `siteCounts` and no retention pass, because summing the four loaders as written is 7 to 8
statements, at the budget's edge (builder check, 2026-12-10).

**The shape of a twin.**

```
# <h1 of the page>

> Пензија 2060 · <path> · ажурирано 2026-12-06 · HTML: https://penzija2060.com/recept/3
> English: https://penzija2060.com/en/recept/3.md

<lead paragraph>

## Македонија денес
Направено од 2006, уште трае.

| | |
|---|---|
| Влезна провизија од секоја уплата | 8,50% при стартот (2006); 1,70% денес (2025) [^mapas-2025] |
| … | … |

## Зошто е ова чекор кон пропаст
…

## Извори
[^mapas-2025]: МАПАС, Годишен извештај 2025, проверено 2026-11-29. https://…
```

Every number keeps the site's Macedonian formatting (`1.247`, `8,50%`); the English twin uses the
English formatting, as the pages do. Footnotes carry the source's full title, publisher, the date
it was checked and its URL. Share cards, the step strip, the language toggle, the join form and
buttons are not rendered; the join ask becomes one line with the address of the page. Letters
(`MP_LETTER`) render as a fenced block so a model quotes them verbatim.

**`llms.txt`** (the convention at llmstxt.org): a short description of the site, then one line per
public page in each language with its `.md` address and a one-sentence description, then the
address of `llms-full.txt`. **`llms-full.txt`**: every public page's Markdown in sitemap order,
Macedonian pages first, then English, separated by a horizontal rule and each starting with its
own `# ` heading and address line, so a person pastes one link and asks anything. It is built from
the same renderers and the same loader calls as the twins; its budget is the sum of the pages
that need the database, so it is produced from one loader pass per domain (counts, roadmap,
positions, endorsements: four or five statements), not one per page, and stays inside the
budget; the test proves it (`siteCounts` once, `demands`, `roadmapSnapshot`, `mpsWithLatestPosition`,
`approvedEndorsements` once per kind: five statements, inside the budget of seven; the demands
come out of `roadmapSnapshot`, which already returns them; see 9.3 and 9.14). Both answer `text/plain; charset=utf-8` (as the convention expects),
cached an hour at the edge.

**Behaviour the twins must share with the pages:** the language is the URL; `/en/...md` is English
with English formatting; a step number that is not 1 to 10 is a 404; the 404 is plain text for a
`.md` address.

### 5.5 Structured data (G5)

Server-rendered `<script type="application/ld+json">` per page, from a `JsonLd` component that
takes a typed object and renders it in the document (Expo Router's `Head` from `expo-router/head`,
or in `+html.tsx` from the route's metadata, builder's choice; it must appear in the server HTML,
not after hydration, and it must escape `</script>` sequences in the JSON).

- Home: `Organization` (name, URL, logo `/favicon-192.png`, `foundingDate` 2026-12-06,
  `founder` as a `Person` by name, from a new typed constant in `src/features/about/data/` (today
  the name exists only in the about-page copy), `email` the public contact address when
  `CONTACT_EMAIL` is set (it is already shown on the about page; omitted from the JSON when the
  variable is absent), `sameAs` empty until handles are registered) and `WebSite` (name, URL, `inLanguage` `mk` and `en`).
- `/prasanja`: `FAQPage` with every entry as `Question`/`Answer` (plain text of the answer).
- Each step page: `Article` with `headline`, `datePublished` 2026-12-06, `dateModified` the page's "updated"
  date of 5.1, `author`/`publisher` the
  Organization, `inLanguage`, `isAccessibleForFree: true`, `license` the CC BY 4.0 URL.
- Every page: `BreadcrumbList` where the page has a crumb (steps under the recipe).
- Nothing about persons other than the founder; MPs are not described in JSON-LD.

The JSON-LD is derived from the same metadata object `pageMetadata` builds from, so a title change
cannot leave the two apart. A test parses every page's server HTML, finds the script, parses the
JSON and checks `@type` and the required fields; Google's Rich Results test is run once by the
maintainer on the deployed pages (checklist step).

### 5.6 Writing to an MP (G6)

**Data.** `data/mps.csv` gains a fifth column, `email`, filled from the Assembly's dataset
"Пратеници 2024-2028" (`Email` field, matched by `UserId` = our `id`; all 120 rows had an address
on 2026-12-10, all under `@sobranie.mk`). `data/mps.sources.md` currently records the decision
*not* to take the email; the paragraph is replaced by the new decision and its reason: the address
is the official, institutional contact of a public office holder, published by the Assembly as open
data for this purpose; it is the only extra field taken (no date of birth, no gender, no photo).
The refresh procedure (fetch the CKAN record, compare, review, `pnpm mps:import`) is written
down there; the import script (`scripts/mps-import.ts`) and `parseMpsCsv` accept the new column,
require it to be a plausible address at `sobranie.mk` (anything else fails the import with the row
named), and the `mps` table gains `email text` (nullable, for a seat whose address is not yet
published; a migration). `upsertMps` writes it; `MpInput` and `MpRow` carry it; the review page is
unchanged.

**Page.** In the MP table each member's row shows the address as text in a new column (at
`md` and wider; below, under the name) and a "Пиши" / "Write" link on the row that opens
`mailto:<address>?subject=<subject>`, the subject being the template letter's subject in the
page's language, URL-encoded (RFC 6068). The body is **not** in the link: measured, the Macedonian
letter is about 4,700 characters once percent-encoded (Cyrillic is six characters per letter), so a
full link is about 5 KB, 120 rows would add about 600 KB to the page's HTML, and desktop Outlook
truncates `mailto:` addresses at about 2,083 characters, so part of the audience would receive a
cut letter (builder check, 2026-12-10). The visitor presses "Пиши" (the address and subject are
filled), then the existing "copy the letter" button and pastes the body. The link is a plain anchor
(React Native Web renders `href` on `Text`/`Link` as `<a>`); no JavaScript, no server. Decided by the maintainer on 2026-12-10: address and subject only, the body by the copy button. The `AskYourMp` box says in one
sentence where the addresses come from, with the dataset's name and the date the file was last
compared, as a dated source like any other (a new entry in the sources registry,
`sobranie-opendata-mps`). The CSV download (`/api/csv/pratenici`) gains the `email` column. The
Markdown twin of `/pratenici` lists the address per member.

**Rules kept.** The address is never stored about a *visitor*; nothing about who clicked the link
is recorded; the link opens the visitor's own program. The party rule is untouched (alphabetical,
neutral grey). The `en:audit` allow-list gains the address pattern, which is ASCII anyway.

### 5.7 Off-site steps (maintainer)

Rows in `docs/launch-checklist.md`, maintainer's actions, with their proof:

- Google Search Console: verify `penzija2060.com` (DNS TXT at Cloudflare, or the HTML file in
  `public/`), submit `https://penzija2060.com/sitemap.xml`. Proof: the sitemap shows "Success" and
  pages appear under Indexing within days.
- Bing Webmaster Tools (one more index that answer engines draw on; not a prerequisite for
  ChatGPT): import from Search Console or verify the same way, submit the sitemap. Proof: the same.
- OpenAI's crawlers: `robots.txt` allows `OAI-SearchBot` and `ChatGPT-User` (the `User-agent: *`
  rule does, as long as no rule is added against them), and a `curl -A OAI-SearchBot` of three
  public pages on the deployment answers 200 (no bot protection in the way). Proof: the three
  status lines.
- Google Rich Results test on `/`, `/prasanja`, `/recept/3`: the structured data is found and
  parses without errors. A FAQ rich result in Google's results is **not** a goal: since 2023 Google
  shows FAQ rich results only for well-known government and health sites; the FAQ JSON-LD stays
  because it is valid structured data that the fetchers and other indexes read.
- A manual check, once, after deploy: paste `https://penzija2060.com/recept/3` into ChatGPT and
  into Claude, ask "what does this page say the entry fee was in 2006 and what is its source?", and
  read the answer against the page. Paste `/llms-full.txt` and ask three FAQ questions. Record the
  result in the checklist row.

### 5.8 What changes where (map for the builder)

| Area | Change |
| --- | --- |
| `src/app/+middleware.ts` | Markdown twins (`.md`, `Accept`), wider matcher; keeps the step 404 |
| `src/app/llms.txt+api.ts`, `llms-full.txt+api.ts` | new API routes |
| `src/app/prasanja.tsx`, `src/app/en/prasanja.tsx` | new page (+ `routes.test.ts` covers it automatically) |
| `src/features/faq/` | data, screen, tests |
| `src/lib/markdown/` | renderers, helpers, tests (snapshot per page kind and language) |
| `src/lib/jsonld.ts`, `src/components/layout/JsonLd.tsx` | structured data |
| `src/components/layout/*` | landmarks / roles; `+html.tsx` adds the alternate link |
| `src/features/recipe/components/FactsTable.tsx`, `mps/components/MpTable.tsx`, `calculator` assumptions | row semantics |
| `src/features/sources/components/*` | URL and date as text |
| `src/features/calculator/components/WorkedExamples.tsx` | new, on `/presmetaj` and the FAQ |
| `data/mps.csv`, `data/mps.sources.md`, `scripts/mps-import.ts`, `src/features/mps/*`, `src/db/schema.ts`, a migration | the address |
| `src/features/sources/data/sources.ts` | `sobranie-opendata-mps` entry |
| `src/lib/sitemap.ts` | `/prasanja`; `robots.txt` unchanged |
| `src/features/about/data/changelog.ts` | one entry for the release |
| `docs/launch-checklist.md` | 5.7 rows; `CLAUDE.md` | the Markdown rule, the MP address rule |

### 5.9 Proof

- **`pnpm check`** green; new unit tests: Markdown renderers (snapshots per page kind, both
  languages; a number formatted the Macedonian way in `mk`, the English way in `en`), the
  middleware (suffix, `Accept` q-values, private pages 404, step 11 404, `Vary`), `llms.txt` lists
  every sitemap path twice, `llms-full.txt` contains every twin, JSON-LD parses and has the
  required fields, FAQ entries all have sources that exist and ids that are unique, worked examples
  equal `compare()` for their inputs, `parseMpsCsv` refuses a bad address, the mail link encodes
  the address and subject (read back with `URLSearchParams.get`, which decodes once), the CSV has
  the column.
- **`subrequests.db.test.ts`** gains every twin and both `llms` routes.
- **`pnpm cls <origin>`** 0.00 on every route, including `/prasanja` and `/en/prasanja`, which join
  the route list in `scripts/cls.ts`.
- **`pnpm en:audit <origin>`** no findings; the audit also fetches each `/en/...md` twin and
  `llms-full.txt`'s English half (an extension of the script, same allow-list).
- **A new `pnpm readable <origin>`** (`scripts/readable.ts`): fetches every public page as a
  fetcher would, strips it to text with the same library class those fetchers use (Readability
  through `@mozilla/readability` + `linkedom` or `jsdom`, dev dependency only), and fails when: the
  `h1` text is not within the first 400 characters of the extracted text; the extracted text does
  not contain every fact row as `label … value` on one line; a cited source's URL is absent from
  the extracted text of the page or of `/izvori`; a page's "updated" date is absent. It also prints
  the first 600 characters of each page so the maintainer reads what a model reads. This is the
  acceptance test for 5.1; it is run like `cls`, against a fresh `pnpm export:web` +
  `pnpm cls:serve`, and is not part of `pnpm check`.
- **Production proof** after deploy (checklist): `curl -H 'Accept: text/markdown'` on three pages,
  `curl /recept/3.md`, `curl /llms-full.txt | wc -c`, the Rich Results test, the pasted-address
  check of 5.7.

## 6. Left to the builder

- The mechanism for content-before-chrome in extracted text (landmarks and roles, or DOM order
  with CSS order; landmarks first), as long as `pnpm readable` passes and `pnpm cls` stays 0.00.
- Real `<table>` elements versus separators for fact rows, decided by the same two gates.
- Where the JSON-LD is rendered (route `Head` or `+html.tsx`), as long as it is in the server HTML.
- The exact FAQ list and wording (drafted for the maintainer's review).
- Markdown helper design, footnote numbering, how the `/pratenici` twin groups members (same as the
  page: by group, alphabetical, with position, date and source).
- Whether `llms-full.txt` is assembled in the middleware module or its own module; the budget test
  decides if it is right.
- The `email` column's place in the MP table at each breakpoint, within the existing table's rules.

## 7. Decisions recorded

- No "open in ChatGPT/Claude" buttons (maintainer, 2026-12-10).
- Approach C, HTML first (maintainer, 2026-12-10).
- MP address as text and as a prefilled mail link; the letter is the existing template; nothing
  passes through the server (maintainer, 2026-12-10).
- The email is the only new field taken from the Assembly's dataset; this reverses the
  2026-11-30 note in `data/mps.sources.md` (builder's proposal, maintainer's decision).
- `.md` suffix plus `Accept` negotiation, both; `llms.txt` and `llms-full.txt` as plain text
  (builder's call, following the published conventions).
- FAQ at `/prasanja` (builder's call on the slug; "прашања" is how the maintainer's friends asked).

## 8. Decided after the builder check (maintainer, 2026-12-10)

1. **The prefilled letter:** address and subject in the row's link; the body by the existing copy
   button. No script, no page weight, no truncation.
2. **The "updated" date:** one `updated` constant per content data module, the page shows the
   latest of the modules it renders, and a Lefthook pre-commit check fails a commit that changes a
   file under `src/features/*/data/` without setting its module's `updated` to today. JSON-LD's
   `dateModified` uses the same value.

## 9. Amended after the external reviews (2026-12-10)

Two external reviewers read sections 1 to 8 and the implementation plan. What they found that
holds against the code is recorded here; where it conflicts with an earlier section, this section
wins. (Points checked and not taken: none of substance. Readability's role filter does not list
`banner` or `main`, as one reviewer noted; React Native Web renders those roles as real `<header>`
and `<main>` elements, which is what the design relies on, and the `pnpm readable` gate decides.)

1. **Release order (5.7, Task 14).** The new `mpsWithLatestPosition` selects the `email` column, so
   the application must never run against a database that lacks it. The order is: migrate the
   preview database, deploy the preview, check it with every address `NULL`, import the CSV into
   the preview, check the addresses and links, then migrate production, import into production,
   deploy production. Adding a nullable column is harmless to the code that is live meanwhile.
2. **`Vary: Accept` on both representations (5.4).** The HTML page at `/recept/3` and the Markdown
   at the same address are two representations of one URL; a shared cache that stored the HTML
   without `Vary: Accept` could serve it to a request that asked for Markdown. So every HTML
   response carries `Vary: Accept` as well, set in `beforeHTMLResponse` in `api/index.ts` next to
   the cache header. Vercel's CDN already keys its cache on `Accept` by default, so on Vercel the
   header changes nothing; it is there for every other cache between the site and a reader. The
   local `pnpm cls:serve` runs `expo serve`, which has no hooks, so the proof is a unit test of the
   exported hook plus a `curl` on the preview deployment, not a local `curl` (final review,
   2026-12-10).
3. **Middleware matcher versus 404s (5.4).** Expo runs the middleware only for paths its matcher
   lists; a narrow matcher would let `/pregled.md` or `/api/health.md` fall through to the router,
   whose 404 is HTML, not the plain-text 404 the design promises. So the matcher lists the public
   page patterns **and** the regular expression `/\.md\/?$/` (Expo's matcher accepts `RegExp`
   entries and tests them raw; a string catch-all such as `/[...rest].md` is never a match, final
   review 2026-12-10), so every `.md` address reaches the function, and it distinguishes three
   cases: a public path with `.md`
   or with an `Accept` that prefers Markdown is a twin; any other `.md` address is a plain-text 404
   with `Vary: Accept`; everything else passes through. The tests go through the exported matcher
   and the function together, not the function alone.
4. **The `UPDATED` rule applies to every module under `src/features/*/data/`**, including the two
   this design adds (`calculator/data/examples.ts`, `about/data/organisation.ts`), and
   `about/data/privacy.ts` keeps one date only: `PRIVACY_UPDATED` is replaced by `UPDATED`.
5. **Text extraction in the gate (5.9).** Readability returns `null` for a document under its
   default 500-character threshold, and plain `textContent` runs adjacent table cells together
   (`LabelValue`). `extractText` therefore: lowers nothing, but when Readability returns `null`
   falls back to the `<main>` element's text (never the whole body); puts one space between
   adjacent cells (`th`, `td`) and one line break after block elements (`p`, `li`, `tr`, `h1`–`h6`,
   `div`, `section`, `article`); collapses horizontal whitespace only; trims each line. Its unit
   fixture is the markup React Native Web emits (`<header>`, `<nav>`, `<main>`, `<footer>`,
   `div[role]`), long enough to clear the threshold, and a second fixture is short so the fallback
   is tested. The gate also checks the calculator's worked examples (each row's age, salary,
   today's figure, blueprint figure and difference on one line) and `/pratenici` (each member's
   name and address on one line), not only the step pages' fact rows.
6. **One FAQ answer in three places (5.2, 5.5).** The `kolku-gubam` answer quotes a computed
   example; HTML, Markdown and JSON-LD must quote the same text. A shared resolver,
   `faqAnswer(entry, language): string`, composes the static answer with the computed values, and
   all three renderers call it. A test asserts the three outputs contain the identical figure.
7. **Snapshot coverage (5.9).** Every Markdown renderer has a snapshot in both languages with
   deterministic fixture data, and assertions on numbers, source URLs, the updated date and the
   internal links, so a renderer that drops half its content or the wrong language fails a test.
8. **The English audit (5.9)** covers every `/en/...md` twin, the English description and page
   list of `llms.txt`, and the English half of `llms-full.txt`, with the existing allow-list.
9. **Legal basis of the addresses (5.6).** The dataset page states no licence ("Лиценца не е
   обезбедена"; `license_id` is null in the CKAN record, checked 2026-12-10). The design does not
   call the data "licensed"; `data/mps.sources.md` records the basis as it is: the addresses are
   the institutional contacts of public office holders, published by the Assembly on its own portal
   for the public to use, and are reproduced unchanged with the source and date; the portal's
   contact for questions is `open.data@sobranie.mk`. Decided by the maintainer on 2026-12-10: no
   enquiry is needed; the members are public office holders and the dataset is public data
   published by the Assembly itself, so the addresses are reproduced with source and date and
   nothing more. The checklist row records this decision.
   `scripts/mps-fetch.ts` writes nothing unless the whole dataset passes: 120 members, unique
   `UserId`s, every one of our ids matched, every `Email` present and at `sobranie.mk`, no
   unknown resource format; a non-conforming address (`_`, `+`, another domain) is a maintainer
   conversation, not a loosened pattern.
10. **The privacy page (5.6).** It gains one sentence, in both languages, for the maintainer's
    review: the members' addresses on `/pratenici` are their official addresses from the Assembly's
    open data; the site records nothing about which member a visitor writes to, and the message is
    written and sent in the visitor's own mail program. `UPDATED` of the privacy module moves to the
    release date.
11. **Indexing by ChatGPT (5.7).** Bing is one more index, not the mechanism; the checklist checks
    OpenAI's own crawlers can fetch the pages (`robots.txt`, a `curl` with their user agent).
12. **Rich results (5.5, 5.7).** The FAQ JSON-LD must be present, parse and carry the required
    fields; a FAQ rich result in Google is not expected and not a release criterion.
13. **Smaller corrections to the plan**, folded in: the mail-link test reads the subject back with
    `URLSearchParams.get` (already decoded; a second decode throws on `%`); the `.md` negotiation
    tests include `text/markdown;q=0` (explicit rejection serves HTML, also with `*/*`), equal
    q-values, a malformed `q`, `/recept/abc.md` and `/recept/0.md` (404) and `/recept/3.md/`
    (404; no trailing-slash normalisation); the readability baseline is taken with the server in a
    second terminal, not backgrounded with `&`; the new API routes follow `robots.txt+api.ts`
    (plain modules, no React, no bootstrap import; `routes.test.ts` covers page routes only);
    `llms-full.txt` has a test for the 503 without a database in production; the CSV parser's tests
    include an address with surrounding spaces (rejected before any trimming) and the fetch script's
    invariants; `foundingDate` 2026-12-06 describes the campaign, which began with the site, and
    the about page says so.
14. **Final review (2026-12-10), folded in.** (a) JSON-LD cannot go through `expo-router/head`:
    the server renderer creates the head context and never reads it, so the `<script>` is rendered
    in the body by the screen (`dangerouslySetInnerHTML`; React 19 leaves a non-async script where
    it is rendered; Google and the fetchers read body JSON-LD). (b) `llms-full.txt` is five
    statements: `siteCounts`, `roadmapSnapshot` (which carries the demands), `approvedEndorsements`
    twice, `mpsWithLatestPosition`. (c) React Native Web renders `role="table"`, `row`, `cell` and
    `columnheader` as plain `div`s, and a fetcher's text of a `div` table runs the cells together
    or splits them over lines; so every row whose parts must stay together is **one text block**:
    a `Text` with nested `Text` spans (`label`, a visible `: ` or ` · `, `value`), for the fact
    rows, the worked examples (a list, not a table) and the member's name with their address and
    the "Пиши" link in one block of the MP table, at every width. The gate's `extractText` is as
    strict as `textContent`: no space is invented between `div` cells. (d) The MP table therefore
    gets no new column: the address and the link sit under the name, in the name's block. (e) The
    `mps.email` column is nullable because of the migration window, when the column exists and no
    import has run (9.1); an empty cell in the CSV is still an error. (f) The mail link is a
    `Text` with `href` and `role="link"` (React Native Web renders an `<a>`), never `TextLink`,
    which localises paths. (g) The privacy page's existing "Последно ажурирано" line becomes the
    shared `UpdatedLine`; the `privacy.updated` key goes. (h) `StepNav` already carries
    `role="navigation"` with the label "Чекори"; nothing new there.
