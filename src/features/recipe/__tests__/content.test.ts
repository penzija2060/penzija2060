import { existsSync } from "node:fs";
import { join } from "node:path";

import { must } from "@/test/must";

import { CHANGELOG } from "@/features/about/data/changelog";
import { AGREEMENT, AGREEMENT_CONSENT, AGREEMENT_NOTE } from "@/features/allies/data/agreement";
import { ASSUMPTIONS } from "@/features/calculator/data/assumptions";
import { PRESETS } from "@/features/calculator/data/presets";
import { MP_LETTER } from "@/features/mps/data/letter";
import { LAW_NOTE, LAW_STEPS } from "@/features/roadmap/data/law";
import { ROADMAP_SEED } from "@/features/roadmap/data/seed";
import { SOURCES, sourceById } from "@/features/sources/data/sources";
import { MPS_SOURCE_ID } from "@/features/sources/utils/usage";
import { en } from "@/i18n/en";
import { mk } from "@/i18n/mk";

import { STEPS, stepByNumber } from "../data/steps";

// Everything the site publishes in its own voice, for the wording rules below.
const ownText = () =>
  JSON.stringify([
    STEPS,
    AGREEMENT,
    AGREEMENT_NOTE,
    AGREEMENT_CONSENT,
    CHANGELOG,
    LAW_STEPS,
    LAW_NOTE,
    ASSUMPTIONS,
    PRESETS,
    ROADMAP_SEED,
    MP_LETTER,
    mk,
    en,
  ]);

test("ten steps, numbered 1..10, nine done", () => {
  expect(STEPS.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(STEPS.filter((s) => s.done)).toHaveLength(9);
  expect(must(stepByNumber(10)).done).toBe(false);
  expect(stepByNumber(0)).toBeUndefined();
  expect(stepByNumber(11)).toBeUndefined();
});

test("every country a step names has a flag file under public/flags", () => {
  const codes = new Set(STEPS.flatMap((s) => s.instead.countries.map((c) => c.code)));
  const missing = [...codes].filter((code) => !existsSync(join("public", "flags", `${code}.svg`)));
  expect(missing).toEqual([]);
});

test("every step has three to five facts, a summary and two countries", () => {
  expect(STEPS.filter((s) => s.facts.length < 3 || s.facts.length > 5).map((s) => s.n)).toEqual([]);
  expect(STEPS.filter((s) => s.instead.countries.length !== 2).map((s) => s.n)).toEqual([]);
  expect(STEPS.filter((s) => s.summary.mk === "" || s.summary.en === "").map((s) => s.n)).toEqual(
    [],
  );
  expect(new Set(STEPS.map((s) => s.slug)).size).toBe(10);
});

test("every fact, summary, instead-rule, assumption, preset, law card and seed item cites a known source", () => {
  const ids = [
    ...STEPS.flatMap((s) => [
      ...s.facts.flatMap((f) => f.sourceIds),
      ...s.summarySourceIds,
      ...s.instead.sourceIds,
    ]),
    ...ASSUMPTIONS.flatMap((a) => a.sourceIds),
    ...PRESETS.flatMap((p) => p.sourceIds),
    ...LAW_STEPS.flatMap((l) => l.sourceIds),
    ...ROADMAP_SEED.flatMap((i) => i.sourceIds),
  ];
  expect(ids.filter((id) => !sourceById(id))).toEqual([]);
  // Every fact row carries at least one source; a number without a source is not published.
  expect(
    STEPS.flatMap((s) => s.facts.filter((f) => f.sourceIds.length === 0).map(() => s.n)),
  ).toEqual([]);
});

// External documents link with https; our own documents (the spec, the blueprint) use their path in
// the public repository, which must exist.
test("every source a step card cites has a short citation in both languages, of about 60 characters at most", () => {
  const ids = [...new Set(STEPS.flatMap((s) => s.summarySourceIds))];
  expect(ids.length).toBeGreaterThan(0);
  for (const id of ids) {
    const short = must(sourceById(id), id).short;
    for (const language of ["mk", "en"] as const) {
      const citation = must(short?.[language], `${id} short (${language})`);
      expect(citation.trim()).not.toBe("");
      expect(citation.length).toBeLessThanOrEqual(60);
    }
  }
});

test("every registered source is cited at least once", () => {
  const cited = new Set([
    ...STEPS.flatMap((s) => [
      ...s.facts.flatMap((f) => f.sourceIds),
      ...s.summarySourceIds,
      ...s.instead.sourceIds,
    ]),
    ...ASSUMPTIONS.flatMap((a) => a.sourceIds),
    ...PRESETS.flatMap((p) => p.sourceIds),
    ...LAW_STEPS.flatMap((l) => l.sourceIds),
    ...ROADMAP_SEED.flatMap((i) => i.sourceIds),
    MPS_SOURCE_ID,
  ]);
  expect(SOURCES.filter((s) => !cited.has(s.id)).map((s) => s.id)).toEqual([]);
});

test("every source has an ISO date, an https url or an existing repository path, and a unique id", () => {
  for (const s of SOURCES) {
    expect(s.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(s.url).toMatch(/^(https:\/\/|docs\/)/);
    if (s.url.startsWith("docs/")) expect(existsSync(join(process.cwd(), s.url))).toBe(true);
  }
  expect(SOURCES.filter((s) => s.kind === "press" && s.url.startsWith("docs/"))).toEqual([]);
  expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length);
  expect(sourceById("no-such-source")).toBeUndefined();
});

test("no 'Северна' / 'North' in our own text", () => {
  expect(ownText()).not.toMatch(/Северна Македонија|North Macedonia/);
});

test("the maintainer works in Skopje; nobody is named as being from it", () => {
  expect(ownText()).not.toMatch(/од Скопје/);
  expect(mk.about.lead).toMatch(/програмер што работи во Скопје/);
  expect(ownText()).not.toMatch(/Munger|Мангер/);
});

test("step 1 wording", () => {
  const step = must(stepByNumber(1));
  expect(step.title.mk).toBe("Намали ги придонесите, но не и ветувањата");
  expect(step.summary.mk).toBe("21,2% во 2008, 18% во 2010. Пензиите што се ветуваа останаа исти.");
});

test("cost blocks only where the model can derive them", () => {
  expect(STEPS.filter((s) => s.cost).map((s) => s.n)).toEqual([3, 4, 5, 6]);
  expect(STEPS.filter((s) => s.cost).map((s) => s.cost)).toEqual([
    "entryFee",
    "allocation",
    "allocation",
    "delay",
  ]);
});

test("roadmap seed has 21 items with unique keys, in the lanes the spec counts", () => {
  expect(ROADMAP_SEED).toHaveLength(21);
  expect(new Set(ROADMAP_SEED.map((i) => i.key)).size).toBe(21);
  const count = (kind: string, lane: string) =>
    ROADMAP_SEED.filter((i) => i.kind === kind && i.lane === lane).length;
  expect([count("milestone", "now"), count("milestone", "later")]).toEqual([6, 4]);
  expect([count("demand", "now"), count("demand", "later")]).toEqual([5, 6]);
  expect(
    ROADMAP_SEED.filter(
      (i) => i.kind === "demand" && i.lane === "later" && i.status !== "proposal",
    ),
  ).toEqual([]);
});

test("presets are the three salaries of the spec, sourced where a source exists", () => {
  expect(PRESETS.map((p) => [p.key, p.salary])).toEqual([
    ["minimum", 34570],
    ["average", 72500],
    ["high", 120000],
  ]);
  expect(must(PRESETS.find((p) => p.key === "minimum")).sourceIds).toEqual(["ujp-bases-2026"]);
  expect(must(PRESETS.find((p) => p.key === "average")).sourceIds).toEqual(["sso-wages-2026"]);
  expect(must(PRESETS.find((p) => p.key === "high")).sourceIds).toEqual([]);
  expect(must(PRESETS.find((p) => p.key === "high")).label.mk).toMatch(/пример/);
});

test("assumptions describe every constant of the model, once", () => {
  const ids = ASSUMPTIONS.map((a) => a.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of [
    "contributionRate",
    "retirementAge",
    "payoutMonths",
    "transferDelayMonths",
    "realReturns",
    "todayWeights",
    "todayAssetFee",
    "todayEntryFee",
    "blueprintAssetFee",
    "blueprintEntryFee",
    "glidePath",
    "constantSalary",
  ]) {
    expect(ids).toContain(id);
  }
  expect(must(ASSUMPTIONS.find((a) => a.id === "glidePath")).sourceIds).toContain(
    "spec-glide-path",
  );
});

test("the agreement is five sentences and the changelog is dated, newest first", () => {
  expect(AGREEMENT).toHaveLength(5);
  expect(CHANGELOG).toHaveLength(7);
  const dates = CHANGELOG.map((c) => c.date);
  expect(dates[0]).toBe("2026-12-11");
  expect([...dates].sort().reverse()).toEqual(dates);
  expect(dates.filter((d) => d === "2026-11-27")).toHaveLength(3);
});

test("the fixed home and calculator strings", () => {
  expect(mk.home.headlineSentence).toBe("Твојата пензија се одлучува оваа зима.");
  expect(mk.home.headlineMark).toBe("оваа зима");
  expect(mk.home.headlineSentence).toContain(mk.home.headlineMark);
  expect(en.home.headlineSentence).toContain(en.home.headlineMark);
  expect(mk.home.headlineDisplay).toBe("Не во 2060.");
  expect(mk.home.headlineDisplayPrefix).toBe("Не во");
  expect(mk.home.kicker).toBe("Нацрт-закон на ЕНЕР, {{date}} — коментари до {{deadline}}");
  expect(mk.home.recipeTitle).toBe("Десет начини да се уништи пензиски систем.");
  expect(mk.home.recipeTitleSecond).toBe("Македонија ги направи девет.");
  // The count and "од" are glued with a no-break space (U+00A0), like every number and its unit.
  expect(mk.home.supportersFirst).toBe("{{count}}\u00A0од првите 100");
  expect(mk.calculator.illustrative).toBe("Илустративен месечен износ, не прогноза");
  expect(en.calculator.illustrative).toBe("An illustrative monthly amount, not a forecast");
});

// i18next picks `_one` / `_other` through Intl.PluralRules; Macedonian puts 1 and 21 in "one" and
// 11 in "other". Node's ICU is proven here; the browser check is Task 9's.
test("Macedonian plural rules and the plural keys they drive", () => {
  const rules = new Intl.PluralRules("mk");
  expect(rules.select(1)).toBe("one");
  expect(rules.select(21)).toBe("one");
  expect(rules.select(11)).toBe("other");
  expect(mk.home.supporters_one).toContain("{{count}}");
  expect(mk.home.supporters_other).toContain("{{count}}");
  expect(en.home.supporters_one).toContain("{{count}}");
});
