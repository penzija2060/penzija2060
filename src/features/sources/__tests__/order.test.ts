import { SOURCES, type Source } from "../data/sources";
import { compareText, sortSources } from "../utils/order";

const sorted = (texts: string[]) => [...texts].sort(compareText);

describe("compareText", () => {
  it("orders Cyrillic by the Macedonian alphabet, with its own letters where they belong", () => {
    const alphabet = "абвгдѓежзѕијклљмнњопрстќуфхцчџш".split("");
    expect(sorted([...alphabet].reverse())).toEqual(alphabet);
    // The letters Chrome's fallback collation would put elsewhere: ѓ after д, ќ after т.
    expect(compareText("ѓ", "е")).toBeLessThan(0);
    expect(compareText("д", "ѓ")).toBeLessThan(0);
    expect(compareText("т", "ќ")).toBeLessThan(0);
    expect(compareText("ќ", "у")).toBeLessThan(0);
    expect(compareText("љ", "м")).toBeLessThan(0);
  });

  it("puts Cyrillic before Latin, and spaces and digits before letters", () => {
    expect(sorted(["World Bank", "ПИОМ", "IMF", "Агенција", "2024", " "])).toEqual([
      " ",
      "2024",
      "Агенција",
      "ПИОМ",
      "IMF",
      "World Bank",
    ]);
  });

  it("ignores case, and a prefix comes first", () => {
    expect(compareText("МАПАС", "мапас")).toBe(0);
    expect(compareText("Мапас", "Мапас, годишен извештај")).toBeLessThan(0);
    expect(compareText("finance think", "Finance Think")).toBe(0);
  });

  it("never asks the runtime's collation, which differs between the server and the browser", () => {
    const spy = jest.spyOn(String.prototype, "localeCompare");
    sorted(["б", "а", "Б", "A"]);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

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
