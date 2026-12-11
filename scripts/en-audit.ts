// Audits the English pages of the built site for what an English visitor should not meet:
//   pnpm export:web && pnpm cls:serve              (the production build is what visitors get)
//   pnpm en:audit http://localhost:8081            (add route paths after the origin to audit only
//                                                   those; `--allowed` also lists what the
//                                                   allowlist let through, and why; `--hydrated`
//                                                   reads each page as Chrome has it once its
//                                                   JavaScript has run, not as the server sent it)
// Fetches every public /en page and reads its server-rendered HTML (<script>, <style> and tags
// removed, the text of the attributes a reader or a screen reader meets kept, entities decoded),
// then prints one line per finding and exits 1 when there is any (2 when the origin cannot be
// reached at all):
//   cyrillic  a run of Cyrillic text that is not data the site shows as it was written
//   grouping  a Macedonian thousands separator (`1.247`) where English writes `1,247`
//   lang      `lang="mk"` anywhere on the page, or an <html> that does not say lang="en"
//   status    a page that answers with another status than it should
// The English Markdown twins (`/en/index.md`, `/en/recept/3.md`, ...), `/llms.txt` (its English
// half: the description and `## Pages`, from the `<!-- en -->` marker to `## Full`) and
// `/llms-full.txt` (the documents whose `HTML:` address is under /en) are read as text with the
// Cyrillic and grouping checks and the same allowlist; their status and content type are checked
// too. Fenced text is audited like the rest: the English twin fences the English letter.
// The same Cyrillic scan runs over every string of `en` (src/i18n/en.ts), for the copy that only
// shows after an action (form errors, a confirmed state) and so is not in the HTML of any page.
// The allowlist is read from the data, never typed here: the brand, the publishers of the sources,
// the members of the Assembly (names, groups, constituencies from data/mps.csv) and the sample
// endorsements (what signers typed). A deployment with its own endorsements shows names this
// script does not know; they are reported, and each one is looked at.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser } from "puppeteer-core";

import { initials } from "@/features/allies/utils/host";
import { parseMpsCsv } from "@/features/mps/utils/csvParse";
import { STEPS } from "@/features/recipe/data/steps";
import { sampleData } from "@/features/sample/sample.server";
import { SOURCES } from "@/features/sources/data/sources";
import { en } from "@/i18n/en";
import { languages } from "@/i18n/languages";
import { localizedHref } from "@/i18n/route";
import { OTHER_LANGUAGE } from "@/lib/markdown/helpers";
import { markdownHref } from "@/lib/markdown/negotiate";
import { SITEMAP_PATHS } from "@/lib/sitemap";

import { englishDocumentsOfFull, englishPartOfLlms } from "./markdown-split";

type Page = { route: string; status?: number };
type Load = (url: URL) => Promise<{ status: number; html: string }>;
type Finding = { route: string; kind: string; detail: string };

// One page per step of the recipe, and the number after the last one (a 404), both read from the
// data so that a step added or removed does not leave this script auditing the wrong pages.
const steps = STEPS.map(({ n }) => ({ route: `/en/recept/${n}` }));
const pastTheLastStep = Math.max(...STEPS.map(({ n }) => n)) + 1;
const PAGES: Page[] = [
  { route: "/en" },
  { route: "/en/presmetaj" },
  // A shared link: the calculator's inputs in the address are what the server renders.
  { route: "/en/presmetaj?vozrast=40&plata=50000" },
  { route: "/en/recept" },
  ...steps,
  { route: "/en/patot" },
  { route: "/en/prasanja" },
  { route: "/en/sojuznici" },
  { route: "/en/pratenici" },
  { route: "/en/za-nas" },
  { route: "/en/izvori" },
  { route: "/en/privatnost" },
  // Without a token these show the "this link does not work" state, which is English copy too.
  { route: "/en/odjavi" },
  { route: "/en/potvrdi" },
  { route: "/en/dobredojde" },
  // The 404 pages: a step that does not exist (the middleware's own HTML), and any other address
  // (the router's not-found screen).
  { route: `/en/recept/${pastTheLastStep}`, status: 404 },
  { route: "/en/nepoznato", status: 404 },
];

// Every public page's English Markdown twin, then the two plain-text files, from the same lists
// the sitemap and the twins' routes use.
type Document = { route: string; type: string; part: (text: string) => string[] };
const MARKDOWN: Document[] = [
  ...SITEMAP_PATHS.map((path) => ({
    route: markdownHref(localizedHref(path, "en")),
    type: "text/markdown",
    part: (text: string) => [text],
  })),
  { route: "/llms.txt", type: "text/plain", part: (text) => [englishPartOfLlms(text)] },
  { route: "/llms-full.txt", type: "text/plain", part: englishDocumentsOfFull },
];

const CYRILLIC = /\p{Script=Cyrillic}/u;
// Cyrillic words with the spaces, digits and punctuation between them: "ИЕ 2", "Партија А".
const RUN = /\p{Script=Cyrillic}+(?:[\s\p{P}\d]+\p{Script=Cyrillic}+)*/gu;
// 1.247 and 12.345.678, but not a date (27.11.2026), an English number (1,247.500) or a decimal
// (0.030%): a grouped number never starts with a zero.
const MK_GROUPING = /(?<![\d.,])(?!0\.)\d{1,3}(?:\.\d{3})+\b/g;
// The text of an attribute is read aloud or shown on hover: names, descriptions, placeholders and
// the content of <meta> (the link-preview text).
const TEXT_ATTRIBUTES = [
  "aria-label",
  "aria-description",
  "alt",
  "title",
  "placeholder",
  "content",
];
const CONTEXT = 30;
const SETTLE_MS = 1000;

// What may stay Macedonian on an English page, and why. Longest first, so that a name is matched
// whole before a shorter one inside it.
function allowlist(): Map<string, string> {
  const mps = parseMpsCsv(readFileSync(join(import.meta.dirname, "../data/mps.csv"), "utf8"));
  const entries: [string, string][] = [
    [en.app.brand, "the brand"],
    // The toggle names each language in that language, and its label is bilingual so that a
    // visitor who landed on the wrong side can find it.
    [languages.mk.label, "the language toggle's name for Macedonian"],
    [en.app.language, "the language toggle's bilingual label"],
    // The link to the other language in an English twin's front matter, named in that language.
    [OTHER_LANGUAGE.en.label, "the Markdown twin's link to the Macedonian page"],
    ...SOURCES.map((source): [string, string] => [source.publisher, "a source's publisher"]),
    ...mps.flatMap((mp): [string, string][] => [
      [mp.name, "a member of the Assembly"],
      [mp.party, "a parliamentary group"],
      [mp.constituency ?? "", "a constituency"],
    ]),
    ...sampleData.endorsements.flatMap((row): [string, string][] => [
      [row.name, "a sample endorsement (typed by the signer)"],
      [initials(row.name), "the avatar initials of a sample endorsement's name"],
      [row.title ?? "", "a sample endorsement (typed by the signer)"],
      [row.quote ?? "", "a sample endorsement (typed by the signer)"],
    ]),
  ];
  const sorted = entries
    .map(([text, why]): [string, string] => [text.replace(/\s+/g, " ").trim(), why])
    .filter(([text]) => CYRILLIC.test(text))
    .sort((a, b) => b[0].length - a[0].length);
  // The first reason stays when two kinds of data share a text (a source published by the brand).
  const reasons = new Map<string, string>();
  for (const [text, why] of sorted) if (!reasons.has(text)) reasons.set(text, why);
  return reasons;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Chrome writes a no-break space as `&nbsp;` when it serialises the page; the server sends it raw.
const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};
const decode = (text: string) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, name: string) => ENTITIES[name] ?? "");

// What a visitor can read in the document: its text, and the text attributes of its tags.
function readable(html: string): string {
  const attributeText = (tag: string) =>
    TEXT_ATTRIBUTES.flatMap((name) => {
      const value = new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
      return value === undefined ? [] : [value];
    }).join(" ");
  return decode(
    html
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
      // React puts a comment between two text nodes; the words on either side belong together.
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<[^>]*>/g, (tag) => ` ${attributeText(tag)} `),
  ).replace(/\s+/g, " ");
}

type Audit = { findings: Finding[]; allowed: Map<string, number> };

// A run of Cyrillic text that is not on the list. Allowed text is blanked out with spaces of the
// same length first, so that each finding can show the words around it as the page has them.
function cyrillicIn(route: string, text: string, allowed: Map<string, string>): Audit {
  const seen = new Map<string, number>();
  let masked = text;
  for (const item of allowed.keys()) {
    // Whole words only: the initials "ИП" must not blank half of another word.
    const whole = new RegExp(`(?<!\\p{L})${escapeRegExp(item)}(?!\\p{L})`, "gu");
    const count = [...masked.matchAll(whole)].length;
    if (count === 0) continue;
    seen.set(item, count);
    masked = masked.replace(whole, (match) => " ".repeat(match.length));
  }
  const findings = [...masked.matchAll(RUN)].map((match): Finding => {
    const at = match.index;
    const around = (from: number, to: number) => text.slice(from, to).replace(/\s+/g, " ");
    const before = around(Math.max(0, at - CONTEXT), at);
    const after = around(at + match[0].length, at + match[0].length + CONTEXT);
    return { route, kind: "cyrillic", detail: `«${match[0]}»   …${before}«»${after}…` };
  });
  return { findings, allowed: seen };
}

// Every string of the English tree, with the path it has in `en`.
function strings(tree: unknown, path: string[] = []): [string, string][] {
  if (typeof tree === "string") return [[path.join("."), tree]];
  if (typeof tree !== "object" || tree === null) return [];
  return Object.entries(tree).flatMap(([key, value]) => strings(value, [...path, key]));
}

// The page as the server sends it.
const served: Load = async (url) => {
  const response = await fetch(url);
  return { status: response.status, html: await response.text() };
};

// The page as Chrome has it once its JavaScript has run: text that only the client writes (a
// stored input, a label set after hydration) is in it, and the server's HTML is not the whole story.
const hydrated =
  (browser: Browser): Load =>
  async (url) => {
    const page = await browser.newPage();
    try {
      const response = await page.goto(url.href, { waitUntil: "networkidle0" });
      await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
      return { status: response?.status() ?? 0, html: await page.content() };
    } finally {
      await page.close();
    }
  };

async function auditPage(
  load: Load,
  origin: string,
  page: Page,
  allowed: Map<string, string>,
): Promise<Audit> {
  const expected = page.status ?? 200;
  const { status, html } = await load(new URL(page.route, origin));
  const findings: Finding[] = [];
  if (status !== expected) {
    findings.push({ route: page.route, kind: "status", detail: `${status}, expected ${expected}` });
  }
  const root = /<html\b[^>]*>/i.exec(html)?.[0] ?? "";
  if (!/\slang="en"/.test(root)) {
    findings.push({ route: page.route, kind: "lang", detail: `<html> says ${root || "nothing"}` });
  }
  for (const match of html.matchAll(/(?<![\w-])lang="mk"/g)) {
    findings.push({
      route: page.route,
      kind: "lang",
      detail: `lang="mk" at ${match.index}: …${html.slice(Math.max(0, match.index - 40), match.index + 20)}…`,
    });
  }
  const text = readable(html);
  for (const match of text.matchAll(MK_GROUPING)) {
    const at = match.index;
    findings.push({
      route: page.route,
      kind: "grouping",
      detail: `${match[0]}   …${text.slice(Math.max(0, at - CONTEXT), at + CONTEXT).replace(/\s+/g, " ")}…`,
    });
  }
  const cyrillic = cyrillicIn(page.route, text, allowed);
  return { findings: [...findings, ...cyrillic.findings], allowed: cyrillic.allowed };
}

// An English twin or plain-text file: its status and type, then the English text of the body.
async function auditDocument(
  origin: string,
  document: Document,
  allowed: Map<string, string>,
): Promise<Audit> {
  const { route } = document;
  const response = await fetch(new URL(route, origin));
  const body = await response.text();
  const findings: Finding[] = [];
  if (response.status !== 200) {
    findings.push({ route, kind: "status", detail: `${response.status}, expected 200` });
  }
  const type = response.headers.get("content-type") ?? "";
  if (!type.startsWith(document.type)) {
    findings.push({ route, kind: "type", detail: `${type || "none"}, expected ${document.type}` });
  }
  const parts = document.part(body);
  if (parts.every((part) => part.trim() === "")) {
    findings.push({ route, kind: "english", detail: "no English text found in the document" });
  }
  const seen = new Map<string, number>();
  for (const part of parts) {
    const text = part.replace(/[^\S\n]+/g, " ");
    for (const match of text.matchAll(MK_GROUPING)) {
      const at = match.index;
      findings.push({
        route,
        kind: "grouping",
        detail: `${match[0]}   …${text.slice(Math.max(0, at - CONTEXT), at + CONTEXT).replace(/\s+/g, " ")}…`,
      });
    }
    const cyrillic = cyrillicIn(route, text, allowed);
    findings.push(...cyrillic.findings);
    for (const [item, count] of cyrillic.allowed) seen.set(item, (seen.get(item) ?? 0) + count);
  }
  return { findings, allowed: seen };
}

// A failure as one line: `localhost` is tried on both IPv4 and IPv6, and Node reports the two
// refusals as an AggregateError with no message of its own.
const describe = (reason: unknown): string => {
  if (reason instanceof AggregateError) return reason.errors.map(describe).join("; ");
  if (reason instanceof Error) return `${reason.name}: ${reason.message}`;
  return String(reason);
};

// One request before anything else: a serve that is not running is one message and exit code 2, not
// the same `fetch failed` once for every page. `fetch` hides the reason (a refused connection, a
// name that does not resolve) in `error.cause`.
async function reachable(origin: string, route: string): Promise<boolean> {
  try {
    await fetch(new URL(route, origin));
    return true;
  } catch (error) {
    console.error(`en-audit: cannot reach ${origin}`);
    console.error(describe(error instanceof Error ? (error.cause ?? error) : error));
    return false;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const showAllowed = args.includes("--allowed");
  const afterHydration = args.includes("--hydrated");
  const [origin, ...only] = args.filter((arg) => !arg.startsWith("--"));
  if (!origin) {
    console.error("Usage: pnpm en:audit <origin> [route ...] [--allowed] [--hydrated]");
    process.exitCode = 2;
    return;
  }
  const allowed = allowlist();
  const pages = only.length > 0 ? only.map((route) => ({ route })) : PAGES;
  const documents = only.length > 0 ? [] : MARKDOWN;
  const first = pages[0];
  if (first && !(await reachable(origin, first.route))) {
    process.exitCode = 2;
    return;
  }
  const findings: Finding[] = [];

  // The installed Chrome (nothing is downloaded), as in `pnpm cls`.
  const browser = afterHydration
    ? await (await import("puppeteer-core")).default.launch({ channel: "chrome", headless: true })
    : undefined;
  try {
    const load = browser ? hydrated(browser) : served;
    for (const page of pages) {
      const audit = await auditPage(load, origin, page, allowed).catch((error: unknown): Audit => {
        const detail = error instanceof Error ? error.message : String(error);
        return { findings: [{ route: page.route, kind: "fetch", detail }], allowed: new Map() };
      });
      findings.push(...audit.findings);
      if (!showAllowed) continue;
      for (const [item, count] of audit.allowed) {
        console.log(`allowed  ${page.route}  «${item}» x${count}  (${allowed.get(item)})`);
      }
    }
  } finally {
    await browser?.close();
  }

  for (const document of documents) {
    const audit = await auditDocument(origin, document, allowed).catch((error: unknown): Audit => {
      const detail = error instanceof Error ? error.message : String(error);
      return { findings: [{ route: document.route, kind: "fetch", detail }], allowed: new Map() };
    });
    findings.push(...audit.findings);
    if (!showAllowed) continue;
    for (const [item, count] of audit.allowed) {
      console.log(`allowed  ${document.route}  «${item}» x${count}  (${allowed.get(item)})`);
    }
  }

  // The strings that only show after an action are not in any page's HTML: scan `en` itself.
  if (only.length === 0) {
    for (const [path, value] of strings(en)) {
      const audit = cyrillicIn(`i18n:${path}`, value.replace(/\s+/g, " "), allowed);
      findings.push(...audit.findings);
      if (!showAllowed) continue;
      for (const [item, count] of audit.allowed) {
        console.log(`allowed  i18n:${path}  «${item}» x${count}  (${allowed.get(item)})`);
      }
    }
  }

  for (const { route, kind, detail } of findings)
    console.log(`${kind.padEnd(8)} ${route}  ${detail}`);
  const checked =
    only.length > 0
      ? pages.length
      : `${pages.length} pages, ${documents.length} markdown documents and every string of en`;
  console.log(`en-audit: ${checked}, ${findings.length} findings`);
  if (findings.length > 0) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
