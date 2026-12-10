import { formatDate, formatNumber, formatNumberIn, years, yearsWord } from "../format";
import { languages } from "../languages";

const mk = languages.mk.separators;
const en = languages.en.separators;
const NBSP = " ";

describe("formatNumber", () => {
  it("uses Macedonian separators", () => {
    expect(formatNumber(1247, mk)).toBe("1.247");
    expect(formatNumber(12.5, mk, 1)).toBe("12,5");
    expect(formatNumber(1234567.891, mk, 2)).toBe("1.234.567,89");
  });

  it("uses English separators", () => {
    expect(formatNumber(1247, en)).toBe("1,247");
    expect(formatNumber(12.5, en, 1)).toBe("12.5");
  });

  it("keeps the sign on negative numbers", () => {
    expect(formatNumber(-1500, mk)).toBe("-1.500");
  });
});

describe("formatDate", () => {
  it("formats ISO dates the way Macedonian documents do", () => {
    expect(formatDate("2026-11-22")).toBe("22.11.2026");
    expect(formatDate("2026-11-22T12:00:00Z")).toBe("22.11.2026");
    expect(formatDate("2026-11-22", "mk")).toBe("22.11.2026");
  });

  it("writes the month out in English, so 06.12 cannot be read as June", () => {
    expect(formatDate("2026-12-06", "en")).toBe("6 December 2026");
    expect(formatDate("2026-11-22T12:00:00Z", "en")).toBe("22 November 2026");
    expect(formatDate("2026-01-01", "en")).toBe("1 January 2026");
  });
});

// The unit is glued to the number with a no-break space (CLAUDE.md, numbers).
describe("years", () => {
  it("picks the Macedonian form from the last digits", () => {
    expect(years(1, "mk")).toBe(`1${NBSP}година`);
    expect(years(21, "mk")).toBe(`21${NBSP}година`);
    expect(years(11, "mk")).toBe(`11${NBSP}години`);
    expect(years(2, "mk")).toBe(`2${NBSP}години`);
    expect(years(30, "mk")).toBe(`30${NBSP}години`);
  });

  it("picks the English form", () => {
    expect(years(1, "en")).toBe(`1${NBSP}year`);
    expect(years(2, "en")).toBe(`2${NBSP}years`);
    expect(years(21, "en")).toBe(`21${NBSP}years`);
  });
});

describe("yearsWord", () => {
  it("is the unit alone, in the same form years() picks", () => {
    expect(yearsWord(21, "mk")).toBe("година");
    expect(yearsWord(45, "mk")).toBe("години");
    expect(yearsWord(1, "en")).toBe("year");
    expect(yearsWord(45, "en")).toBe("years");
  });
});

test("formatNumberIn groups by the language's separators", () => {
  expect(formatNumberIn(1247, "mk")).toBe("1.247");
  expect(formatNumberIn(1247, "en")).toBe("1,247");
});
