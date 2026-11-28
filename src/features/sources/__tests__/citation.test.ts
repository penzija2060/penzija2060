import { must } from "@/test/must";

import { SOURCES, sourceById } from "../data/sources";
import { shortCitation } from "../utils/citation";

describe("shortCitation", () => {
  it("is the short citation in the language, when the source has one", () => {
    const source = must(sourceById("financethink-ps61"), "financethink-ps61");
    expect(shortCitation(source, "mk")).toBe("Finance Think, PS61, 05.10.2026");
    expect(shortCitation(must(sourceById("mapas-ar-2024"), "mapas-ar-2024"), "en")).toBe(
      "MAPAS, annual report 2024",
    );
  });

  it("is the publisher when the source has none", () => {
    const source = must(
      SOURCES.find((candidate) => candidate.short === undefined),
      "a source without a short citation",
    );
    expect(shortCitation(source, "mk")).toBe(source.publisher);
    expect(shortCitation(source, "en")).toBe(source.publisher);
  });

  it("is never the full title, which is what the card had no room for", () => {
    for (const source of SOURCES) {
      for (const language of ["mk", "en"] as const) {
        expect(shortCitation(source, language)).not.toBe(source.title[language]);
      }
    }
  });
});
