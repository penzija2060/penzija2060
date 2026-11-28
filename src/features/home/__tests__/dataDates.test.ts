import type { Source } from "@/features/sources/data/sources";
import { SOURCES } from "@/features/sources/data/sources";

import { dataDates, latestCheckedOn } from "../utils/dataDates";

const source = (id: string, checkedOn: string): Source => ({
  id,
  kind: "primary",
  title: { mk: id, en: id },
  publisher: "Test",
  url: "https://example.test",
  checkedOn,
});

describe("latestCheckedOn", () => {
  it("is the latest date among the sources with the prefix", () => {
    const sources = [
      source("mapas-a", "2026-11-20"),
      source("mapas-b", "2026-11-27"),
      source("mapas-c", "2026-10-01"),
      source("piom-a", "2026-12-31"),
    ];
    expect(latestCheckedOn("mapas-", sources)).toBe("2026-11-27");
  });

  it("is null when no source has the prefix", () => {
    expect(latestCheckedOn("dzr-", [source("mapas-a", "2026-11-20")])).toBeNull();
  });
});

describe("dataDates", () => {
  it("names the three agencies in the language, each with its own latest date", () => {
    const sources = [
      source("mapas-a", "2026-11-26"),
      source("piom-a", "2026-09-30"),
      source("piom-b", "2026-10-02"),
      source("dzr-a", "2026-02-03"),
    ];
    expect(dataDates("mk", sources)).toEqual([
      { name: "МАПАС", checkedOn: "2026-11-26" },
      { name: "ПИОМ", checkedOn: "2026-10-02" },
      { name: "ДЗР", checkedOn: "2026-02-03" },
    ]);
    expect(dataDates("en", sources).map((agency) => agency.name)).toEqual([
      "MAPAS",
      "PIOM",
      "Audit Office",
    ]);
  });

  it("leaves out an agency with no source rather than showing it without a date", () => {
    expect(dataDates("mk", [source("mapas-a", "2026-11-26")])).toEqual([
      { name: "МАПАС", checkedOn: "2026-11-26" },
    ]);
  });

  it("finds all three agencies in the real source registry", () => {
    expect(dataDates("mk", SOURCES)).toHaveLength(3);
  });
});
