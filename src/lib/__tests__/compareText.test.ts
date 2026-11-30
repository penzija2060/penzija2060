import { spyOnLocaleMethods } from "@/test/localeSpies";

import { compareText } from "../compareText";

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
    const spies = spyOnLocaleMethods();
    sorted(["б", "а", "Б", "A"]);
    expect(spies.length).toBeGreaterThan(0);
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });
});
