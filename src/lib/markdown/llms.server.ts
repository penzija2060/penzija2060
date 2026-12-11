import type { AnyDb } from "@/db/atomic.server";
import { stepByNumber } from "@/features/recipe/data/steps";
import { parseStepNumber } from "@/features/recipe/utils/stepPath";
import { languageCodes, type Language } from "@/i18n/languages";
import { localizedHref } from "@/i18n/route";
import { SITEMAP_PATHS } from "@/lib/sitemap";

import { translator } from "./helpers";
import { markdownHref } from "./negotiate";
import type { MdContext } from "./pages";
import {
  alliesPage,
  database,
  homePage,
  loadAllies,
  loadCounts,
  loadMps,
  loadRoadmap,
  mpsPage,
  pathPage,
  STATIC,
} from "./serve.server";
import { stepMd } from "./pages";

// The index of the site for language models (the llmstxt.org convention) and the whole site as one
// Markdown file. `llms.txt` is static. `llms-full.txt` loads each dataset once (five statements,
// not one set per page) and renders every page of both languages from it.

// Written in front of the English half of llms.txt; scripts/markdown-split.ts splits on it.
const EN_MARKER = "<!-- en -->";

const trimSlash = (origin: string) => origin.replace(/\/+$/, "");

// Each page's title key; the home page's is two keys and a step's is its own title.
const TITLES: Record<string, string> = {
  "/presmetaj": "calculator.title",
  "/recept": "recipe.title",
  "/patot": "path.title",
  "/prasanja": "faq.title",
  "/sojuznici": "allies.title",
  "/pratenici": "mps.title",
  "/za-nas": "about.title",
  "/izvori": "sources.title",
  "/privatnost": "privacy.title",
};

// The description key of each page that has its own; a step is described by its own summary.
const DESCRIPTIONS: Record<string, string> = {
  "/": "llms.pageDescriptions.home",
  "/presmetaj": "llms.pageDescriptions.calculator",
  "/recept": "llms.pageDescriptions.recipe",
  "/patot": "llms.pageDescriptions.path",
  "/prasanja": "llms.pageDescriptions.faq",
  "/sojuznici": "llms.pageDescriptions.allies",
  "/pratenici": "llms.pageDescriptions.mps",
  "/za-nas": "llms.pageDescriptions.about",
  "/izvori": "llms.pageDescriptions.sources",
  "/privatnost": "llms.pageDescriptions.privacy",
};

function pageLine(path: string, language: Language, base: string): string {
  const t = translator(language);
  const step = /^\/recept\/(\d+)$/.exec(path);
  const found = step === null ? undefined : stepByNumber(parseStepNumber(step[1]) ?? 0);
  const title =
    found !== undefined
      ? found.title[language]
      : path === "/"
        ? `${t("home.headlineSentence")} ${t("home.headlineDisplay")}`
        : t(TITLES[path] as "faq.title");
  const description =
    found !== undefined
      ? found.summary[language]
      : t(DESCRIPTIONS[path] as "llms.pageDescriptions.home");
  return `- [${title}](${base}${markdownHref(localizedHref(path, language))}): ${description}`;
}

/** `/llms.txt`: the description in both languages and every public page's Markdown address. */
export function llmsTxt(origin: string): string {
  const base = trimSlash(origin);
  const part = (language: Language) => [
    `> ${translator(language)("llms.description")}`,
    [
      `## ${translator(language)("llms.pagesHeading")}`,
      "",
      ...SITEMAP_PATHS.map((path) => pageLine(path, language, base)),
    ].join("\n"),
  ];
  return [
    `# ${translator("mk")("app.brand")}`,
    ...part("mk"),
    // The first byte of the English half: `pnpm en:audit` reads from here to `## Full`.
    EN_MARKER,
    ...part("en"),
    [
      "## Full",
      "",
      `- [llms-full.txt](${base}/llms-full.txt): ${translator("mk")("llms.fullDescription")} ${translator("en")("llms.fullDescription")}`,
    ].join("\n"),
    "",
  ].join("\n\n");
}

/**
 * `/llms-full.txt`: every page in sitemap order, Macedonian first, then English, each with its own
 * heading and address line, separated by a rule. Reads the database for five statements in all
 * (counts, roadmap, both kinds of endorsement, members); in production without one it throws the
 * 503 `requireDb` throws. `db` is for tests.
 */
export async function llmsFullTxt(origin: string, db?: AnyDb): Promise<string> {
  const base = trimSlash(origin);
  const source = database(db);
  const [counts, roadmap, allies, mps] = await Promise.all([
    loadCounts(source),
    loadRoadmap(source),
    loadAllies(source),
    loadMps(source),
  ]);

  const render = (path: string, ctx: MdContext): string => {
    const step = /^\/recept\/(\d+)$/.exec(path);
    if (step !== null) {
      const found = stepByNumber(parseStepNumber(step[1]) ?? 0);
      if (found !== undefined) return stepMd(found, ctx);
    }
    switch (path) {
      case "/":
        return homePage(counts, roadmap.demands, ctx);
      case "/patot":
        return pathPage(counts, roadmap, ctx);
      case "/sojuznici":
        return alliesPage(allies, ctx);
      case "/pratenici":
        return mpsPage(mps, ctx);
    }
    const page = STATIC[path];
    if (page === undefined) throw new Error(`No Markdown for ${path}`);
    return page(ctx);
  };

  return languageCodes
    .flatMap((language) =>
      SITEMAP_PATHS.map((path) => render(path, { language, origin: base }).trimEnd()),
    )
    .join("\n\n---\n\n")
    .concat("\n");
}
