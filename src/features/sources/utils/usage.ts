import { ASSUMPTIONS } from "@/features/calculator/data/assumptions";
import { PRESETS } from "@/features/calculator/data/presets";
import { ENER_SOURCE_ID } from "@/features/home/data/home";
import { dataStripSourceIds } from "@/features/home/utils/dataDates";
import { STEPS } from "@/features/recipe/data/steps";
import { LAW_STEPS } from "@/features/roadmap/data/law";
import { ROADMAP_SEED } from "@/features/roadmap/data/seed";
import { en } from "@/i18n/en";
import type { LocalizedText } from "@/i18n/languages";
import { mk } from "@/i18n/mk";

// A page that cites a source: the Macedonian path (render it with `localizedHref`) and the name
// the sources page gives the link, in both languages.
export type SourceUsage = { href: string; label: LocalizedText };

const HOME: SourceUsage = {
  href: "/",
  label: { mk: mk.sources.usageHome, en: en.sources.usageHome },
};
const CALCULATOR: SourceUsage = {
  href: "/presmetaj#pretpostavki",
  label: { mk: mk.nav.calculator, en: en.nav.calculator },
};
const PATH: SourceUsage = {
  href: "/patot",
  label: { mk: mk.nav.path, en: en.nav.path },
};
const MPS: SourceUsage = {
  href: "/pratenici",
  label: { mk: mk.nav.mps, en: en.nav.mps },
};
// The roster's addresses (`data/mps.csv`): cited by the MPs page (`AskYourMp`), which shows them.
// Kept as a hand-coded line: the page's rows come from the database, so there is no data module to
// derive it from.
export const MPS_SOURCE_ID = "sobranie-opendata-mps";
const step = (n: number): SourceUsage => ({
  href: `/recept/${n}`,
  label: {
    mk: mk.recipe.stepLabel.replace("{{n}}", String(n)),
    en: en.recipe.stepLabel.replace("{{n}}", String(n)),
  },
});

// Where each page keeps its source ids. A page cites the sources of its own data, so this reads
// the data itself and cannot drift from it. A step's page cites its facts (`FactsTable`) and its
// instead-rule (`InsteadBox`); the step's one-line `summarySourceIds` are cited by its card on the
// home page only (`citedOnHome`).
const stepsCiting = (id: string) =>
  STEPS.filter(
    (s) => s.instead.sourceIds.includes(id) || s.facts.some((fact) => fact.sourceIds.includes(id)),
  );

// The home page: the kicker's draft law, the data strip's dates, and the one-line source of each
// step's card (`summarySourceIds`).
const citedOnHome = (id: string) =>
  id === ENER_SOURCE_ID ||
  dataStripSourceIds().includes(id) ||
  STEPS.some((s) => s.summarySourceIds.includes(id));

const citedByCalculator = (id: string) =>
  ASSUMPTIONS.some((a) => a.sourceIds.includes(id)) ||
  PRESETS.some((preset) => preset.sourceIds.includes(id));

const citedOnPath = (id: string) =>
  LAW_STEPS.some((law) => law.sourceIds.includes(id)) ||
  ROADMAP_SEED.some((item) => item.sourceIds.includes(id));

/**
 * The pages that cite a source, each once: the home page, the calculator's list of assumptions,
 * the recipe steps in order, then the path. Empty for an id nothing cites (the content test
 * asserts there is none among the registered sources).
 */
export function sourceUsage(id: string): SourceUsage[] {
  return [
    ...(citedOnHome(id) ? [HOME] : []),
    ...(citedByCalculator(id) ? [CALCULATOR] : []),
    ...stepsCiting(id).map((s) => step(s.n)),
    ...(citedOnPath(id) ? [PATH] : []),
    ...(id === MPS_SOURCE_ID ? [MPS] : []),
  ];
}
