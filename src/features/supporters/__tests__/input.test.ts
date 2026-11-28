import { cleanSource, parseLanguage } from "../utils/input";

describe("cleanSource", () => {
  test("keeps a plain Macedonian path", () => {
    expect(cleanSource("/")).toBe("/");
    expect(cleanSource("/presmetaj")).toBe("/presmetaj");
    expect(cleanSource("/recept/3")).toBe("/recept/3");
  });

  test("drops the language prefix, the query and the hash", () => {
    expect(cleanSource("/en/presmetaj")).toBe("/presmetaj");
    expect(cleanSource("/en")).toBe("/");
    expect(cleanSource("/presmetaj?vozrast=45&plata=90000")).toBe("/presmetaj");
    expect(cleanSource("/recept/3#cena")).toBe("/recept/3");
  });

  test("anything else becomes the home page", () => {
    for (const value of [
      undefined,
      null,
      42,
      "",
      "presmetaj",
      "https://example.test/",
      "//example.test",
      "/a b",
      "/<script>",
      `/${"a".repeat(100)}`,
    ]) {
      expect(cleanSource(value)).toBe("/");
    }
  });
});

test("parseLanguage accepts mk and en and defaults to Macedonian", () => {
  expect(parseLanguage("en")).toBe("en");
  expect(parseLanguage("mk")).toBe("mk");
  expect(parseLanguage("de")).toBe("mk");
  expect(parseLanguage(undefined)).toBe("mk");
  expect(parseLanguage(["en"])).toBe("mk");
});
