import { STEPS } from "@/features/recipe/data/steps";
import { dataStripSourceIds } from "@/features/home/utils/dataDates";
import { must } from "@/test/must";

import { SOURCES } from "../data/sources";
import { sourceUsage } from "../utils/usage";

const hrefs = (id: string) => sourceUsage(id).map((usage) => usage.href);

describe("sourceUsage", () => {
  it("names the recipe step that cites a source, as 'Чекор N' and 'Step N'", () => {
    expect(hrefs("mapas-ar-2024")).toContain("/recept/3");
    const step = must(sourceUsage("mapas-ar-2024").find((usage) => usage.href === "/recept/3"));
    expect(step.label).toEqual({ mk: "Чекор 3", en: "Step 3" });
  });

  it("finds a source in a step's summary, its facts or its instead-rule", () => {
    const summary = must(STEPS[0]?.summarySourceIds[0]);
    expect(hrefs(summary)).toContain("/recept/1");
    const fact = must(STEPS[0]?.facts[0]?.sourceIds[0]);
    expect(hrefs(fact)).toContain("/recept/1");
    const instead = must(STEPS[0]?.instead.sourceIds[0]);
    expect(hrefs(instead)).toContain("/recept/1");
  });

  it("sends an assumption or a preset to the calculator's list of assumptions", () => {
    expect(hrefs("spec-glide-path")).toContain("/presmetaj#pretpostavki");
    // The minimum wage preset's source.
    expect(hrefs("ujp-bases-2026")).toContain("/presmetaj#pretpostavki");
    const calculator = must(
      sourceUsage("spec-glide-path").find((usage) => usage.href === "/presmetaj#pretpostavki"),
    );
    expect(calculator.label).toEqual({ mk: "Пресметај", en: "Calculator" });
  });

  it("sends a law card or a roadmap item to the path", () => {
    expect(hrefs("law-referendum-2005")).toContain("/patot");
    expect(must(sourceUsage("law-referendum-2005").find((u) => u.href === "/patot")).label).toEqual(
      { mk: "Патот", en: "The path" },
    );
  });

  it("sends the draft law's source (the kicker) and the data strip's sources to the home page", () => {
    expect(hrefs("ener-2026-11-22")).toContain("/");
    const strip = dataStripSourceIds();
    expect(strip.length).toBeGreaterThanOrEqual(3);
    for (const id of strip) expect(hrefs(id)).toContain("/");
    expect(must(sourceUsage("ener-2026-11-22").find((u) => u.href === "/")).label).toEqual({
      mk: "Почетна",
      en: "Home",
    });
  });

  it("lists a page once, however many times it cites the source", () => {
    for (const { id } of SOURCES) {
      const list = hrefs(id);
      expect(list).toEqual([...new Set(list)]);
    }
  });

  it("lists the recipe steps in order", () => {
    for (const { id } of SOURCES) {
      const steps = hrefs(id)
        .filter((href) => href.startsWith("/recept/"))
        .map((href) => Number(href.slice("/recept/".length)));
      expect(steps).toEqual([...steps].sort((a, b) => a - b));
    }
  });

  it("is empty for an id that is not registered", () => {
    expect(sourceUsage("no-such-source")).toEqual([]);
  });

  it("finds every registered source cited somewhere", () => {
    expect(SOURCES.filter((source) => sourceUsage(source.id).length === 0)).toEqual([]);
  });
});
