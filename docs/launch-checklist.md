# Launch checklist

Everything that can be built and proven on a laptop is done (section 0). What is left is outward-facing: accounts, keys, a database, two deployments, a public repository. Each step below has what it needs decided, the commands, the values and where they go, and the check that proves it. Nothing here has been run.

**Rules for whoever runs a step** (the maintainer, or the builder with the maintainer's explicit go-ahead for that step):

- Ask before: the Expo organisation, `eas init`, any `eas deploy`, the Neon project, the Resend key, the GitHub repository. One go-ahead covers one step.
- Commands that touch a database name it on the command line (`DATABASE_URL=… pnpm …`). A value in the environment beats `.env.local`, so a stray `.env.local` cannot redirect a command, but do not rely on it: type the target.
- Secrets are pasted into the Neon, Resend and EAS dashboards or typed at a prompt, never committed, never written into a file in this repository, never into a chat.
- A proof that fails stops the checklist at that step. Fix the cause, then repeat the proof.

**Three traps** (each one fails quietly):

1. **`EMAIL_HMAC_KEY` never changes.** It makes one address one row. Generate the production one once and copy it into a password manager before it goes anywhere else. If the EAS environment is ever recreated, this is the one value that cannot be regenerated: a different key makes every stored address look new.
2. **`eas deploy` packs the local `.env` files into the deployment** (`.env`, `.env.local`, `.env.production`, `.env.production.local`; read in `eas-cli` 27.10.0, `build/worker/assets.js`). The EAS environment overrides a name it also defines, but a name only the local file defines rides along silently: a leftover `DATABASE_URL` in `.env.local` would let a production deploy with a missing variable run on the wrong database instead of answering 503. Before every deploy, `ls -a | grep '^\.env'` must print only `.env.example`, and run the deploy as `EXPO_NO_DOTENV=1 pnpm deploy:web…` as well (the variable makes the CLI skip the files).
3. **`preview` is created from an empty `main` and never from a filled one.** A Neon branch copies its parent's data. Once `main` holds real addresses, "reset from parent" or a new branch from `main` puts them in `preview`.

## 0. Proven locally, before this checklist (Task 19a)

Run on the production build served by `pnpm cls:serve` (an in-memory stand-in for Neon, sample data and the 120 members). The numbers are in `.superpowers/sdd/2026-11-28-penzija-2060-implementation/task-19-report.md` (local to the builder's machine, not in the repository); the short form:

- `pnpm check` green; client bundle grep (`neondatabase|resend|expo-server|PUBLIC_ORIGIN|satori|env.server|origin.server`) prints nothing.
- `pnpm cls` over the whole matrix, `--jobs=3`: 96 cells (48 routes and stored-input variants, 1440x900 and 390x844, dark scheme, throttled), every one CLS 0.00, no stalled cell (about 28 minutes).
- `pnpm en:audit` 0 findings (also `--hydrated`); `pnpm share:render` 23 cards, 0 written.
- `/pregled`, `/potvrdi`, `/dobredojde`, `/odjavi` (and their `/en` twins, `/en/pregled` being a 404 by design) answer `cache-control: no-store`; `/sitemap.xml` has 38 urls, `/robots.txt` 9 disallows and a `Sitemap:` line; `/api/health` answers `{"ok":true,"db":true}`.
- `pnpm neon:check:local` (the same script as `pnpm neon:check`, against the stand-in) prints `ok`.

What no local proof can show, and the steps below do: the neon-http driver against real Neon, the confirmation email arriving, `deferTask` on EAS Hosting, the request's host on EAS (same-origin checks), the `Origin` and `cf-connecting-ip` headers behind Cloudflare, `no-store` surviving the CDN, and CI on GitHub.

## 1. Decisions to make first

| # | Decision | Who | Default / recommendation | Needed by |
| --- | --- | --- | --- | --- |
| D1 | Expo organisation name | maintainer | `penzija2060` (owns the project and the free domain) | step 2 |
| D2 | Neon region | maintainer | Frankfurt (`aws-eu-central-1`): the Privacy page says "Frankfurt" / «Франкфурт»; another region means correcting the page | step 3 |
| D3 | Production email sender | maintainer | A domain used only for mail, verified at Resend (spec section 9: a cheap domain, or a mailbox on a provider that verifies single senders); never a `split-scan` sender. Launch-blocking for the public join flow, not for the build | step 5, gate G1 |
| D4 | Preview address | maintainer | The stable alias `preview` of the free domain, `https://penzija2060--preview.expo.app` (the usual pattern of an EAS alias; not verifiable until the first deploy, which step 8 checks) | step 6 |
| D5 | Production domain | maintainer | `https://penzija2060.expo.app` for now. If it is taken, or a custom domain is chosen: change `SITE_HOST` in `scripts/share/cards.tsx` and the two addresses in `src/features/mps/data/letter.ts` (lines 26 and 46), run `pnpm share:render`, commit | step 2 (before any share card is published) |
| D6 | `CONTACT_EMAIL` | maintainer | A project address, not a personal one (spec section 11, item 4). The About and Privacy pages promise it | step 6 |
| D7 | `VIBER_URL` | maintainer | The invitation link of the founding group's Viber community | step 6 |
| D8 | Reviewer accounts | maintainer | One account per person who approves endorsements and records MP positions; the name is shown on everything the account records. A role ("Уредник на Пензија 2060") or a person's name | step 4 |
| D9 | Repository owner and the author address in the history | maintainer | `gh repo create penzija-2060` puts it under the logged-in user; under an organisation use `<org>/penzija-2060`. All commits carry one author address (`git log --format=%ae \| sort -u`), and it becomes public with the history. Keep it, or rewrite the history to a no-reply address **before the first push** | step 10a |
| D10 | `REPOSITORY_URL` | follows D9 | `https://github.com/<owner>/penzija-2060`, set in `production` once the repository exists | step 10a |

## 2. Expo organisation and project

Decides: D1, D5. Runs: the maintainer (the organisation is created in the browser), then the builder.

```bash
# 1. https://expo.dev → create the organisation `penzija2060` (D1)
npx eas-cli login
npx eas-cli init            # account `penzija2060`, project `penzija-2060`
```

`app.config.ts` is dynamic, so `eas init` may not write to it and will print the lines to add. The builder (not the maintainer, not the script) adds them, then commits:

```ts
owner: "penzija2060",
extra: { eas: { projectId: "<the id eas init printed>" } },
```

```bash
git commit -am "build: link the EAS project"
```

Proof: `npx eas-cli project:info` names `@penzija2060/penzija-2060`; `pnpm typecheck` is green.

The first `eas deploy` (step 8) asks for the project's free subdomain: enter `penzija2060`. If EAS says it is taken, stop: that is D5.

## 3. Neon project

Decides: D2. Runs: the maintainer in the Neon console.

- Create the project `penzija-2060`, region AWS Europe (Frankfurt, `eu-central-1`), the default Postgres version. The default branch is `main`: it is production.
- Create the branch `preview` from `main` **now, while `main` is empty** (trap 3).
- Copy the connection string of each branch (role and database the project created, `sslmode=require`) into a password manager as `NEON_MAIN` and `NEON_PREVIEW`. Use the direct (not pooled) string for the commands below; the site works with either.

Proof: both hosts contain `eu-central-1`; the console shows two branches, `main` and `preview`.

## 4. Fill both databases

Decides: D8, and the review of `data/mps.csv` (review item C1) before `main` is filled. Runs: builder or maintainer. `preview` now; `main` only after `preview` has passed the Neon check (step 7) and C1 is closed.

```bash
read -rs TARGET        # paste NEON_PREVIEW (later NEON_MAIN); one branch at a time; nothing is echoed or kept in the history
DATABASE_URL="$TARGET" pnpm db:migrate
DATABASE_URL="$TARGET" pnpm roadmap:seed         # prints "21 items"
DATABASE_URL="$TARGET" pnpm mps:import           # prints "120 rows"
DATABASE_URL="$TARGET" pnpm reviewers add <email> "<name>"   # one per D8; prints a one-time password, once
unset TARGET
```

`db:migrate` is drizzle-kit, which connects through `@neondatabase/serverless` over a WebSocket (it prints `Using '@neondatabase/serverless' driver`). That path has never run against a real Neon: if it fails, stop and send the output; do not paste the SQL by hand, because the migration history would then be wrong. Pass each password on in person or over a private channel; it is stored only as a hash. `pnpm reviewers list` shows the accounts; `reset` issues a new password.

Proof, per branch: the Neon console lists the tables `supporters`, `endorsements`, `mps`, `mp_positions`, `roadmap_items`, `rate_limits`, `review_accounts`, `review_sessions`; running `roadmap:seed` and `mps:import` again prints the same counts and nothing else (they are safe to repeat); `pnpm reviewers list` names the accounts.

## 5. Resend

Decides: D3 for production; preview needs no decision. Runs: the maintainer in the Resend dashboard.

- Create the account and an API key with sending access for `preview` (a second key for `production`, so one can be revoked without the other).
- `preview` sender: `Пензија 2060 <onboarding@resend.dev>`. Resend delivers it only to the account owner's own address, which is enough for the smoke test. Its `resend.dev` host is also what makes the join form show `join.previewNotice` ("Преглед: …").
- `production` sender: after D3, add the domain at Resend and put the DNS records it lists (SPF, DKIM) at the domain's registrar; add a DMARC record. Sender: `Пензија 2060 <<name>@<verified domain>>`.

Proof: `preview`: the dashboard shows the key. `production`: the domain shows Verified; a test email to an address outside the maintainer's own domain arrives and is not in spam (gate G2 repeats this through the site).

## 6. EAS environments

Decides: D4, D6, D7. Runs: builder or maintainer. Two environments, because `expo export` always builds as production and the site fails closed without its variables. Generate the two secrets per environment:

```bash
openssl rand -hex 32     # EMAIL_HMAC_KEY (trap 1), run once per environment
openssl rand -hex 32     # RATE_LIMIT_SALT, run once per environment
```

| Variable | `preview` | `production` | Visibility |
| --- | --- | --- | --- |
| `DATABASE_URL` | `NEON_PREVIEW` | `NEON_MAIN` | `sensitive` |
| `RESEND_API_KEY` | the preview key | the production key | `sensitive` |
| `EMAIL_FROM` | `Пензија 2060 <onboarding@resend.dev>` | `Пензија 2060 <<name>@<verified domain>>` (D3) | `plaintext` |
| `EMAIL_HMAC_KEY` | 32 random bytes, hex | 32 random bytes, hex, once, never changed | `sensitive` |
| `RATE_LIMIT_SALT` | 32 random bytes, hex | a different 32 random bytes, hex | `sensitive` |
| `PUBLIC_ORIGIN` | the preview origin (D4): `https://` and the host, nothing else (a path is dropped; a value that is not an address is silently ignored and the request's own origin is used, so the proofs in step 8 matter) | `https://penzija2060.expo.app` (D5) | `plaintext` |
| `VIBER_URL` | D7 | D7 | `plaintext` |
| `CONTACT_EMAIL` | D6 | D6 | `plaintext` |
| `REPOSITORY_URL` | leave unset | set in step 10a | `plaintext` |

Never set `SAMPLE_DATA` or `NODE_ENV` in EAS.

```bash
npx eas-cli env:set preview --name PUBLIC_ORIGIN --value "https://penzija2060--preview.expo.app" --visibility plaintext
npx eas-cli env:set preview --name DATABASE_URL --visibility sensitive        # without --value it should prompt, which keeps the secret out of the shell history; if it does not, pass --value and clear the history afterwards
# … the same two forms for every row, in `preview`, then in `production`
```

Use `sensitive`, not `secret`, for the four secrets: the deploy embeds only the variables whose value EAS returns, and a `secret` is not returned (`createManifestAsync` skips a null value), so the site would answer 503. That is read in the `eas-cli` 27.10.0 source, not tried: `/api/health` in step 8 shows it (`db: false` means the variables did not arrive). The flags are those of 27.10.0 (`eas env:set --help` shows the current ones).

Proof: `npx eas-cli env:list --environment preview` and `… --environment production` each list every name in the table that applies to them (plus `REPOSITORY_URL` in `production` after step 10a), with the right values for `EMAIL_FROM`, `PUBLIC_ORIGIN`, `VIBER_URL`, `CONTACT_EMAIL`; `DATABASE_URL` differs between the two (compare the host, never print the value into a shared chat).

## 7. Neon integration check (once, on `preview` only)

Runs: builder or maintainer. Confirming a pledge takes a supporter number from `supporter_number_seq`, and deleting a row does not give it back: on `main` this would make the first real supporter #3. `preview` does not matter.

```bash
DATABASE_URL="<NEON_PREVIEW>" pnpm neon:check
```

Expected (the host and the run id differ):

```
neon-check on <host of the preview branch>
It will CREATE in `supporters`: …
It will DELETE every row whose email ends in @neon-check.invalid.
two confirmations at once: #N and #M
three simultaneous pledges for one address: 1 row (created, resent, resent)
deleted 3 rows
ok
```

Proof: `ok`, with N and M different. Any other output stops the launch: it means the driver and PGlite disagree; send the output to the builder.

## 8. Preview deploy and smoke test

Runs: builder or maintainer, from a checkout where `ls -a | grep '^\.env'` prints only `.env.example` (trap 2).

```bash
EXPO_NO_DOTENV=1 pnpm deploy:web      # pnpm export:web, then eas deploy --environment preview --alias preview
```

`deploy:web` is a normal deployment that takes the alias `preview` (D4) and the variables of the `preview` environment. EAS prints the deployment URL and the alias URL: the alias origin must equal `PUBLIC_ORIGIN` in `preview`. If it does not, correct the variable (or D4) and deploy again before anything else.

Set `P` to that origin and run:

```bash
P=https://penzija2060--preview.expo.app     # the alias origin EAS printed

curl -s $P/api/health                                   # {"ok":true,"db":true}
for p in / /en /recept/3 /patot /pratenici /sitemap.xml /robots.txt /izvori /za-nas /privatnost /presmetaj; do printf '%s ' $p; curl -s -o /dev/null -w '%{http_code}\n' $P$p; done   # all 200
curl -s -o /dev/null -w '%{http_code}\n' $P/recept/11   # 404
curl -s $P/sitemap.xml | grep -o '<loc>' | wc -l        # 38
curl -s $P/sitemap.xml | grep -o '<loc>[^<]*' | grep -vc "<loc>$P"   # 0: every url starts with PUBLIC_ORIGIN
curl -s $P/robots.txt | grep -c '^Disallow:'            # 9
curl -s $P/robots.txt | grep '^Sitemap:'                # Sitemap: <PUBLIC_ORIGIN>/sitemap.xml
curl -s $P/recept/3 | grep -o '<meta property="og:image" content="[^"]*"'   # starts with $P/share/step-3.png
curl -s $P/ | grep -o '<link rel="canonical" href="[^"]*"'                  # href="$P/"
for p in '/pregled' '/dobredojde?m=x' '/potvrdi' '/odjavi' '/en/dobredojde?m=x' '/en/potvrdi' '/en/odjavi'; do printf '%s ' "$p"; curl -sI "$P$p" | grep -i '^cache-control'; done   # every line: no-store
curl -sI $P/en/pregled | head -1                         # 404: there is no English review page
curl -s -o /dev/null -w '%{size_download}\n' $P/pratenici   # for the record; the local launch-state build is 198,612 bytes
```

Then, in a browser, with the Resend account owner's own address (the test sender delivers only to it):

1. Join on `/`. The form says to check the email and shows the preview notice. The email arrives **after** the answer (`deferTask` on EAS has no local test); the link starts with `PUBLIC_ORIGIN`, not with the unique deployment URL. If the form answered but nothing arrived, read the deployment logs for `confirmation email failed:`.
2. Open the link: `/potvrdi?t=…` shows a button and has not confirmed anything (a mail scanner opening it must not confirm). Press it: the welcome page shows `#<M+1>`, the number after the second one step 7 printed (`#3` on a branch that has only had the Neon check), because the check took two numbers from the sequence and deleting its rows does not give them back; the share card downloads.
3. Open the same emailed link and confirm again: still `#<M+1>`, and a new manage link works.
4. On the welcome page (`/dobredojde?m=…`) follow the delete link to `/odjavi?m=…` and press its button: the deletion email arrives; join again with the same address and get a new, higher number. (After the Neon check the form on `/` may still invite "#1": it counts from the rows that remain, while the sequence is ahead. That is expected on `preview`, where gaps do not matter.)
5. Same-origin and rate limits: the POST in item 1 must not be a 403. Optional, on `preview` only: `for i in 1 2 3 4; do curl -s -o /dev/null -w '%{http_code}\n' -X POST $P/api/pledge -H "Origin: $P" -H 'Content-Type: application/json' -d '{"email":"limit-check@example.com","language":"mk"}'; done` prints 200 200 200 429, and the 429 carries a `Retry-After` header (`curl -si` shows it).
6. Language: `/en` renders English with the toggle returning to the same page; then from the builder's machine `pnpm en:audit $P` (add `--hydrated`; `--allowed` prints what was accepted). **On the real deployment it reports the real endorsement text and MP data it cannot know: read every hit, do not suppress.**
7. By eye, because the code was read but never run with real rows: the Welcome page for a real supporter; the signed-in `/pregled` (sign in with an account from step 4; the heading order) and one action on each tab; `/en/pratenici` and `/pratenici` with the filter `?partija=ВЛЕН`.
8. Optional but cheap: `pnpm cls $P / /en /recept/3 /pratenici` against the real network and real rows.

Proof: every command above prints what its comment says, items 1 to 4 are done with the real mailbox, `pnpm en:audit $P` ends with `0 findings` or with hits you have each read and accepted.

## 9. Maintainer's content review

Walk every Macedonian page with the builder (`/`, `/presmetaj`, `/recept` and the ten steps, `/patot`, `/sojuznici`, `/pratenici`, `/za-nas`, `/privatnost`, `/izvori`) and then the English ones. Corrections land as `content:` commits; each factual correction after launch is also a `CHANGELOG` entry (`src/features/about/data`; the page `/za-nas#greska` shows it).

| # | What to review | Where | What to do with the answer |
| --- | --- | --- | --- |
| C1 | **`data/mps.csv`**, 120 rows, before `pnpm mps:import` runs against `main`: names exactly as the Assembly lists them, the group of each member, the constituencies | `data/mps.csv`, how it was made: `data/mps.sources.md` | corrections to the CSV, then import |
| C2 | **Every i18n draft, both languages**: the builder wrote them, the maintainer approves each public string | `src/i18n/mk.ts`, `src/i18n/en.ts`; the ten steps and the sources in `src/features/recipe`, `src/features/sources` | `content:` commits |
| C3 | **Endorsement retention text** (Privacy page): pending endorsements nobody decides in 30 days are deleted; a rejection clears the contact address, title, website, quote and logo and keeps the name, kind, reason, reviewer and dates; approved entries stay until the signer asks for removal by email. The code does exactly this; the maintainer decides whether it is what the page should promise | `privacy` strings; `src/lib/retention.server.ts` | wording, or a code change if the policy changes |
| C4 | **"Shared calculator link" sentence** on the Privacy page: a shared link carries age and salary in its address, so whoever has the link sees them; the server uses them only to draw the page. Suggested sentence for the "No tracking" card: «Споделен линк до калкулаторот ги носи твоите два броја во својата адреса, па ги гледа секој што го има линкот; серверот ги користи само за да ја нацрта страницата.» | `src/i18n/mk.ts` and `en.ts`, `privacy` | add, adjust or decline |
| C5 | **The share cards** after any copy edit of a step's title, summary or cited short names: run `pnpm share:render`, look at the changed PNGs, commit them. `pnpm share:render` must print `23 cards, 0 written` once the copy is final | `public/share/` | `content:` commit with the PNGs |
| C6 | **`font-display: optional`**: on a slow first visit the page keeps a metric-matched fallback font until the next visit, which is what keeps layout shift at 0.00. The alternative (`swap`) shows the real font sooner and moves text | `scripts/fonts.ts`, then `pnpm fonts` | keep, or reverse (one constant) and re-run `pnpm cls` |
| C7 | **Group names in the MPs filter**: the "party" column holds the parliamentary group as sobranie.mk lists it (Твоја Македонија 58, За европска иднина 18, Европски фронт 11, ВЛЕН 10, Левица 6, Движење ЗНАМ - За наша Македонија 5, and 12 members in no group) | `data/mps.csv`, the filter chips on `/pratenici` | keep, or change what the chips say |
| C8 | **The MPs CSV is outside CC BY 4.0**: the portal states no licence, so `LICENSE-content.md` and the About page's licence card exclude `data/mps.csv` and the table built from it | `LICENSE-content.md` | confirm the carve-out |
| C9 | **Neon region** and the Privacy page's "Frankfurt" | D2 | change one or the other |
| C10 | **`PUBLIC_ORIGIN`**: the preview environment carries the preview alias, `production` the production domain; if `preview` carried the production domain, preview emails and canonical links would point at production | step 6 | proof in step 8 |
| C11 | **`CONTACT_EMAIL`, `VIBER_URL`, `REPOSITORY_URL`** are set in `production` before launch; the About and Privacy pages promise the address and link the repository | D6, D7, D10 | gate G4 |
| C12 | **English dates** are `dd.mm.yyyy`, which a US reader can misread as `mm.dd.yyyy` | `formatDate` in `src/i18n/format.ts` | keep, or one function per language |
| C13 | **The email placeholder colour**: it is now `muted` (6.84:1 on white, AA). `faint` (about 2.7:1) is lighter and was rejected by the contrast test. If the look should be lighter, a dedicated token with at least 4.5:1 is the answer | `src/theme/theme.ts`, `src/theme/__tests__/contrast.test.ts` | keep, or a new token |
| C14 | **From the design spec's open items** (section 11), not blocking the build: the ENER comment deadline for the draft of 22.11.2026 (the kicker and milestone 3 need it); the exact wording of the five agreement sentences and the MP letter; whether the About page says where the maintainer is from; the trademark search and social handles; whether the Law on Referendum (81/2005) was amended and which body keeps the voter register today, before the Article 71 cards go public | the spec | decisions, then `content:` commits |

## 10. Public launch gates

The site goes public only when **all** of these hold. The maintainer decides; nobody else.

- **G1.** The production sender is decided (D3) and `EMAIL_FROM` in `production` is a verified sender at Resend.
- **G2.** One confirmation email has been delivered to an address **outside the maintainer's own domain**, through the site, and confirmed through the page. Before the production deploy, prove it on the preview deployment: set `EMAIL_FROM` in `preview` to the production sender (and use a Resend key that may send from that domain), redeploy (`pnpm deploy:web`), join with an outside address, open the email, confirm through the button, then delete that test pledge with its manage link. After 10b, repeat once on production with the same kind of test pledge. Every pledge that is confirmed and then deleted retires a number on its database, so a production test pledge that is deleted makes the first real supporter #2: either keep it as the maintainer's own pledge, or accept the gap.
- **G3.** `join.previewNotice` no longer shows: `curl -s $P/ | grep -c 'Преглед: пораките'` prints `0` (it shows whenever `EMAIL_FROM` contains `resend.dev`). Check it on `preview` after the G2 redeploy and again on production after 10b.
- **G4.** `CONTACT_EMAIL`, `VIBER_URL` and `REPOSITORY_URL` are set in `production` (C11).
- **G5.** The content review (section 9) is done: C1 to C11 closed, C12 to C14 decided.
- **G6.** Nothing in the repository is secret. The history, apart from this checklist's own diffs (its example output once held a host name): `git log --all -p -- . ':(exclude)docs/launch-checklist.md' | grep -anE '(^|[^A-Za-z0-9_])re_[A-Za-z0-9]{20,}|\.neon\.tech|npg_[A-Za-z0-9]{8,}'` prints nothing; the current files, this checklist included: `git grep -nE '(^|[^A-Za-z0-9_])re_[A-Za-z0-9]{20,}|\.neon\.tech|npg_[A-Za-z0-9]{8,}'` prints nothing; and `git ls-files | grep -E '^\.env'` prints only `.env.example`. A hit is a leaked key or connection string: stop, rotate it, and clean the history before the first push. The repository is public from its first push, with its whole history (D9).

### 10a. The repository

Ask first. Then:

```bash
gh repo create penzija-2060 --public --source . --push      # or <org>/penzija-2060 (D9)
npx eas-cli env:set production --name REPOSITORY_URL --value "https://github.com/<owner>/penzija-2060" --visibility plaintext
```

Proof: the repository shows the whole history and no `.superpowers/` or `docs/research/sources/`; **CI has never run on GitHub**, so open a pull request (any change) or run `gh workflow run check.yml`, and the `Check` workflow (`pnpm install --frozen-lockfile`, `pnpm check`) must go green.

### 10b. Production deploy

From a checkout with no `.env.local` (trap 2), once G1 to G6 hold (G2 and G3 proven on `preview`):

```bash
git status --short                 # clean, on main, at the commit that passed pnpm check
EXPO_NO_DOTENV=1 pnpm deploy:web:prod
```

The first production deploy of a project must be run by an app admin on the maintainer's machine (EAS sets up the production domain then). Verify `https://penzija2060.expo.app`: set `P` to it and rerun the whole step 8 block (`PUBLIC_ORIGIN` is now the production domain; skip item 4's deletion of a real person and the rate-limit loop), then repeat G2 and G3 on it.

If a production deploy misbehaves: `npx eas-cli deploy:alias --prod --id <the previous deployment's id>` points the domain back; `eas deploy:delete <id>` removes the bad one.

### After launch

- Every factual correction is a `CHANGELOG` entry as well as a `content:` commit.
- Reviewers' passwords rotate with `pnpm reviewers reset <email>`; a lost one is not recoverable.
- `RATE_LIMIT_SALT` may rotate; `EMAIL_HMAC_KEY` never.
- The retention (pending pledges 7 days, rate-limit rows, review sessions 30 days) runs on requests that happen anyway; a probe on `/api/health` every few minutes keeps it running on a quiet site.
