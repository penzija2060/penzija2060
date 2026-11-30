import { SOURCES, type Source } from "../data/sources";
import { sortSources } from "../utils/order";

describe("sortSources", () => {
  const source = (id: string, publisher: string, mk: string, en: string): Source => ({
    id,
    kind: "primary",
    title: { mk, en },
    publisher,
    url: "https://example.test",
    checkedOn: "2026-11-27",
  });

  it("is by publisher, then by title in the language of the page", () => {
    const sources = [
      source("c", "Б издавач", "а", "Z"),
      source("b", "А издавач", "б", "A"),
      source("a", "А издавач", "а", "B"),
    ];
    expect(sortSources(sources, "mk").map((s) => s.id)).toEqual(["a", "b", "c"]);
    expect(sortSources(sources, "en").map((s) => s.id)).toEqual(["b", "a", "c"]);
  });

  it("keeps every source once and leaves its input alone", () => {
    const before = SOURCES.map((s) => s.id);
    const result = sortSources(SOURCES, "mk");
    expect(result.map((s) => s.id).sort()).toEqual([...before].sort());
    expect(SOURCES.map((s) => s.id)).toEqual(before);
  });
});
