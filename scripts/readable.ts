// Reads every public page the way a chatbot's fetcher does and fails when it reads badly:
//   pnpm export:web && pnpm cls:serve              (the production build is what visitors get)
//   pnpm readable http://localhost:8081            (add --only=/recept/3,/en/recept/3 to read
//                                                   only those pages, --show=600 to print the
//                                                   first 600 characters of each page's text)
// Per page: R1 the <h1> is in the first 400 characters; R2 (a step) each fact label is followed
// by its value on one line; R3 (a step) every cited source's address is in the page or in
// /izvori; R4 the "updated" line is there; R5 (/presmetaj) each worked example is one line, in
// order; R6 (/pratenici) each address is on one line with the name before it. Exits 1 on any FAIL.
import { parseHTML } from "linkedom";

import { STEPS } from "@/features/recipe/data/steps";
import { sourceById } from "@/features/sources/data/sources";
import { languageCodes, type Language } from "@/i18n/languages";
import { formatNumberIn } from "@/i18n/format";
import { localizedHref } from "@/i18n/route";
import { SITEMAP_PATHS } from "@/lib/sitemap";

import { extractText, hasOnLine } from "./readable/extract";

const UPDATED_PREFIX: Record<Language, string> = { mk: "Ажурирано", en: "Updated" };
const norm = (value: string) => value.replace(/\s+/g, " ").trim();
const squeeze = (value: string) => value.replace(/\s+/g, "");

// The shape Task 4's `workedExamples()` returns: one row of the calculator's worked-example table.
type WorkedExample = {
  age: number;
  salary: number;
  today: number;
  blueprint: number;
  difference: number;
};

function arg(name: string): string | undefined {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit?.slice(name.length + 3);
}

const origin = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!origin) {
  console.error("usage: pnpm readable <origin> [--only=/path,...] [--show=600]");
  process.exit(2);
}
const base = origin.replace(/\/+$/, "");
const only = arg("only")?.split(",");
const show = Number(arg("show") ?? 0);

async function fetchPage(href: string) {
  const response = await fetch(`${base}${href}`);
  const html = await response.text();
  return { status: response.status, html, ...extractText(html, `${base}${href}`) };
}

// The member's name: the first heading (or strong) of the anchor's row, else the row's first text.
function memberName(anchor: Element): string {
  const row = anchor.closest('[role="row"], [role="listitem"], li, tr');
  if (!row) return "";
  const heading = row.querySelector('[role="heading"], h1, h2, h3, h4, h5, h6, strong');
  if (heading?.textContent?.trim()) return norm(heading.textContent);
  const first = extractText(`<main>${row.outerHTML}</main>`, "").text.split("\n")[0];
  return norm(first ?? "");
}

async function workedExamples(): Promise<WorkedExample[] | undefined> {
  try {
    // A variable path, so that a missing module is a run-time miss and not a typecheck error.
    const path = "@/features/calculator/data/examples";
    const module = (await import(path)) as { workedExamples: () => WorkedExample[] };
    return module.workedExamples();
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "ERR_MODULE_NOT_FOUND" || code === "MODULE_NOT_FOUND") return undefined;
    throw error;
  }
}

const failures: string[] = [];
const fail = (route: string, check: string, detail: string) =>
  failures.push(`FAIL ${route} ${check}: ${detail}`);

async function main() {
  const examples = await workedExamples();
  if (!examples) console.log("R5 skipped: no worked examples yet");
  let mailtoSeen = false;
  const izvori: Partial<Record<Language, string>> = {};
  const izvoriText = async (language: Language) =>
    (izvori[language] ??= (await fetchPage(localizedHref("/izvori", language))).text);

  let pages = 0;
  for (const language of languageCodes) {
    for (const path of SITEMAP_PATHS) {
      const href = localizedHref(path, language);
      if (only && !only.includes(href) && !only.includes(path)) continue;
      pages += 1;
      const page = await fetchPage(href);
      if (show > 0) console.log(`\n== ${href} (${page.status})\n${page.text.slice(0, show)}`);
      if (page.status !== 200) {
        fail(href, "status", String(page.status));
        continue;
      }
      const { text, html } = page;

      const h1 = norm(parseHTML(html).document.querySelector("h1")?.textContent ?? "");
      if (!h1) fail(href, "R1", "no <h1>");
      // A heading of several blocks (the home page's sentence and its big line) has no space where
      // its textContent joins them and a line break in the text, so the comparison ignores space.
      else if (!squeeze(text.slice(0, 400)).includes(squeeze(h1)))
        fail(href, "R1", `h1 not first: ${h1}`);

      const step = STEPS.find((s) => path === `/recept/${s.n}`);
      if (step) {
        for (const fact of step.facts) {
          if (!hasOnLine(text, fact.label[language], fact.value[language]))
            fail(href, "R2", fact.label[language]);
        }
        const ids = new Set([
          ...step.summarySourceIds,
          ...step.instead.sourceIds,
          ...step.facts.flatMap((f) => f.sourceIds),
        ]);
        for (const id of ids) {
          const url = sourceById(id)?.url;
          if (!url) fail(href, "R3", `unknown source ${id}`);
          else if (!text.includes(url) && !(await izvoriText(language)).includes(url))
            fail(href, "R3", `${id} ${url}`);
        }
      }

      if (!text.includes(UPDATED_PREFIX[language])) fail(href, "R4", UPDATED_PREFIX[language]);

      if (path === "/presmetaj" && examples) {
        for (const row of examples) {
          const f = (n: number) => formatNumberIn(n, language);
          if (
            !hasOnLine(
              text,
              String(row.age),
              f(row.salary),
              f(row.today),
              f(row.blueprint),
              f(row.difference),
            )
          )
            fail(href, "R5", `age ${row.age}, salary ${f(row.salary)}`);
        }
      }

      if (path === "/pratenici") {
        const anchors = [...parseHTML(html).document.querySelectorAll('a[href^="mailto:"]')];
        for (const a of anchors) {
          mailtoSeen = true;
          const address = decodeURIComponent(
            (a.getAttribute("href") ?? "").slice(7).split("?")[0] ?? "",
          );
          const name = memberName(a);
          if (!name) fail(href, "R6", `no name in the row of ${address}`);
          else if (!hasOnLine(text, name, address)) fail(href, "R6", `${name} / ${address}`);
        }
      }
    }
  }
  if (!mailtoSeen) console.log("R6: no addresses on the page");

  for (const line of failures) console.log(line);
  if (failures.length > 0) process.exit(1);
  console.log(`ok: ${pages} pages`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(2);
});
