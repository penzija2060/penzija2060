import { FAQ, faqAnswer } from "@/features/faq/data/faq";
import type { PublicEndorsement } from "@/features/allies/types";
import { STEPS, stepByNumber } from "@/features/recipe/data/steps";
import type { RoadmapItem } from "@/features/roadmap/types";
import type { MpRow } from "@/features/mps/types";
import { SOURCES, sourceById } from "@/features/sources/data/sources";
import { formatNumberIn } from "@/i18n/format";
import type { Language } from "@/i18n/languages";
import { localizedHref, routeLanguage } from "@/i18n/route";
import { must } from "@/test/must";

import {
  aboutMd,
  alliesMd,
  calculatorMd,
  faqMd,
  homeMd,
  mpsMd,
  pathMd,
  privacyMd,
  recipeIndexMd,
  sourcesMd,
  stepMd,
} from "..";

const origin = "https://example.test";
const LANGUAGES: Language[] = ["mk", "en"];

const demand = (key: string, lane: "now" | "later", status: string): RoadmapItem => ({
  key,
  kind: "demand",
  lane,
  order: 1,
  title: { mk: `Барање ${key}`, en: `Demand ${key}` },
  text: { mk: "текст.", en: "text." },
  status,
});
const milestone = (key: string, lane: "now" | "later", status: string): RoadmapItem => ({
  key,
  kind: "milestone",
  lane,
  order: 1,
  title: { mk: `Пресврт ${key}`, en: `Milestone ${key}` },
  text: { mk: "опис.", en: "description." },
  status,
  target: 1000,
  progress: 1247,
  date: "2026-12-09",
  sourceUrl: "https://example.test/doc",
});
const demands = [demand("a", "now", "none"), demand("b", "later", "proposal")];
const milestones = [milestone("m1", "now", "current"), milestone("m2", "later", "later")];
const counts = {
  supporters: 1247,
  lastNumber: 1250,
  organisations: 3,
  mpsFor: 2,
  mpsTotal: 120 as const,
};
const person: PublicEndorsement = {
  slug: "p",
  name: "Пример Личност",
  title: "Економист",
  quote: "Точно.",
  signedAt: "2026-12-10",
};
const organisation: PublicEndorsement = {
  slug: "o",
  name: "Пример Организација",
  website: "https://example.test",
  signedAt: "2026-12-08",
};
const mps: MpRow[] = [
  {
    id: "1",
    name: "Прв Пратеник",
    party: "Б група",
    constituency: "Прва",
    email: "prv@sobranie.mk",
    position: "for",
    date: "2026-12-10",
    sourceUrl: "https://example.test/izjava",
  },
  {
    id: "2",
    name: "Втор Пратеник",
    party: "А група",
    constituency: "Втора",
    email: null,
    position: "no_reply",
  },
];

const pages = (language: Language): Record<string, string> => {
  const ctx = { language, origin };
  return {
    home: homeMd({ counts, demands }, ctx),
    calculator: calculatorMd(undefined, ctx),
    recipe: recipeIndexMd(undefined, ctx),
    step3: stepMd(must(stepByNumber(3)), ctx),
    path: pathMd({ milestones, demands, updatedAt: "2026-12-09" }, ctx),
    faq: faqMd(undefined, ctx),
    allies: alliesMd({ organisations: [organisation], experts: [person] }, ctx),
    mps: mpsMd(mps, ctx),
    about: aboutMd(undefined, ctx),
    sources: sourcesMd(undefined, ctx),
    privacy: privacyMd(undefined, ctx),
  };
};

describe.each(LANGUAGES)("markdown pages (%s)", (language) => {
  const output = pages(language);

  it("puts each member's address in the MPs table", () => {
    expect(must(output.mps)).toContain("prv@sobranie.mk");
  });

  it.each(Object.keys(output))("renders %s as a stable document", (name) => {
    const text = must(output[name]);
    expect(text.endsWith("\n")).toBe(true);
    expect(text.endsWith("\n\n")).toBe(false);
    expect(text).toMatchSnapshot();
  });

  it.each(Object.keys(output))("%s starts with its title and carries the updated line", (name) => {
    const text = must(output[name]);
    expect(text).toMatch(/^# .+\n\n> Пензија 2060 · /);
    expect(text).toMatch(
      language === "mk"
        ? /Ажурирано \d\d\.\d\d\.\d{4} · HTML: /
        : /Updated \d{1,2} \w+ \d{4} · HTML: /,
    );
  });

  it.each(Object.keys(output))("%s links its own pages to their Markdown twins", (name) => {
    const text = must(output[name]);
    const internal = [...text.matchAll(/\]\((https:\/\/example\.test[^)]*)\)/g)].map(
      (m) => m[1] ?? "",
    );
    for (const url of internal) {
      if (url.includes("/api/")) continue;
      expect(url).toMatch(/\.md(#[\w-]+)?$|\/presmetaj$|\/sojuznici$|\/patot$|\/$/);
      if (language === "en") expect(url).toMatch(/^https:\/\/example\.test\/en(\/|$)/);
      else expect(url).not.toMatch(/^https:\/\/example\.test\/en(\/|$)/);
    }
    // A twin's address names the page's own language.
    for (const url of internal.filter((url) => url.includes(".md"))) {
      const href = url
        .replace(origin, "")
        .replace(/\.md(#.*)?$/, "")
        .replace(/\/index$/, "");
      expect(routeLanguage(href === "" ? "/" : href)).toBe(language);
      expect(localizedHref(href === "" ? "/" : href, language).replace(/^\/en\/$/, "/en")).toBe(
        href === "" ? "/" : href,
      );
    }
  });

  it("cites every source of a step by its full address", () => {
    const step = must(stepByNumber(3));
    const text = must(output.step3);
    const ids = [...step.facts.flatMap((fact) => fact.sourceIds), ...step.instead.sourceIds];
    for (const id of ids) expect(text).toContain(must(sourceById(id)).url);
  });

  it("states the facts of step 3 in one table row each", () => {
    const step = must(stepByNumber(3));
    const lines = must(output.step3).split("\n");
    for (const fact of step.facts) {
      const found = lines.find(
        (line) =>
          line.startsWith("|") &&
          line.includes(fact.label[language]) &&
          line.includes(fact.value[language]),
      );
      expect(found).toBeDefined();
    }
  });

  it("lists every source on the sources page with its address", () => {
    for (const source of SOURCES) expect(must(output.sources)).toContain(source.url);
  });

  it("quotes every FAQ answer verbatim", () => {
    for (const entry of FAQ) expect(must(output.faq)).toContain(faqAnswer(entry, language));
    const losses = must(FAQ.find((entry) => entry.id === "kolku-gubam"));
    expect(must(output.faq)).toContain(faqAnswer(losses, language));
  });

  it("lists every step of the recipe", () => {
    for (const step of STEPS) expect(must(output.recipe)).toContain(step.title[language]);
  });

  it("groups the MPs by party, alphabetically, with the letter in a fence", () => {
    const text = must(output.mps);
    expect(text.indexOf("## А група")).toBeGreaterThan(-1);
    expect(text.indexOf("## А група")).toBeLessThan(text.indexOf("## Б група"));
    expect(text).toContain("```text\n");
    expect(text).toContain("https://example.test/izjava");
  });
});

describe.each(LANGUAGES)("markdown citations and formats (%s)", (language) => {
  const output = pages(language);

  it("gives every footnote mark a line with an address, and every cited address its line", () => {
    for (const [name, text] of Object.entries(output)) {
      const used = new Set([...text.matchAll(/\[\^(\d+)\](?!:)/g)].map((m) => m[1]));
      const defined = [...text.matchAll(/^\[\^(\d+)\]: .* · (\S+)$/gm)];
      for (const mark of used) {
        const line = defined.find((m) => m[1] === mark);
        expect([name, mark, line !== undefined]).toEqual([name, mark, true]);
        expect(must(line)[2]).toMatch(/^https?:\/\/|^docs\//);
      }
      expect(defined.length).toBe(used.size);
    }
  });

  it("states the calculator and FAQ figures and the allies and about dates in the language's format", () => {
    const salary = formatNumberIn(72500, language);
    expect(salary).toBe(language === "mk" ? "72.500" : "72,500");
    expect(must(output.calculator)).toContain(salary);
    expect(must(output.faq)).toContain(salary);
    expect(must(output.faq)).toContain(formatNumberIn(15066, language));
    const signed = language === "mk" ? "10.12.2026" : "10 December 2026";
    expect(must(output.allies)).toContain(signed);
    const changelog = language === "mk" ? "06.12.2026" : "6 December 2026";
    expect(must(output.about)).toContain(`**${changelog}**`);
  });

  it("gives the step cost line its age with the unit", () => {
    const text = must(pages(language).step3);
    expect(text).toMatch(language === "mk" ? /30\s+години/ : /30\s+years/);
  });
});

describe("markdown formatting", () => {
  it("uses Macedonian numbers and dates in mk", () => {
    const text = pages("mk");
    expect(must(text.step3)).toContain("8,50%");
    expect(must(text.home)).toContain(formatNumberIn(1247, "mk"));
    expect(must(text.home)).toContain("1.247");
    expect(must(text.home)).toContain("1.251");
    expect(must(text.path)).toContain("1.247");
    expect(must(text.path)).toContain("09.12.2026");
    expect(must(text.mps)).toContain("10.12.2026");
    expect(must(text.step3)).toContain("/recept/3");
  });

  it("uses English numbers and dates in en", () => {
    const text = pages("en");
    expect(must(text.step3)).toContain("8.50%");
    expect(must(text.home)).toContain("1,247");
    expect(must(text.home)).toContain("1,251");
    expect(must(text.mps)).toContain("10 December 2026");
    expect(must(text.step3)).toContain("/en/recept/3");
    expect(must(text.step3)).toContain("HTML: https://example.test/en/recept/3\n");
    expect(must(text.step3)).toContain("Македонски: https://example.test/recept/3.md");
    expect(must(text.home)).toContain("(https://example.test/en/pratenici.md)");
    expect(must(pages("mk").home)).toContain("English: https://example.test/en/index.md");
  });

  it("starts a step with its title", () => {
    const step = must(stepByNumber(3));
    for (const language of LANGUAGES) {
      expect(must(pages(language).step3).startsWith(`# ${step.title[language]}\n`)).toBe(true);
    }
  });

  it("carries none of the chrome", () => {
    for (const language of LANGUAGES) {
      for (const text of Object.values(pages(language))) {
        expect(text).not.toMatch(/Skip to|Прескокни|Main navigation|<[a-z]+[ >]/i);
      }
    }
  });
});
