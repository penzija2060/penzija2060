import { fitFontSize, numberCardFileName, numberCardLabel } from "../utils/numberCard";

describe("numberCardLabel", () => {
  it("is the number with the language's group separator, after a hash", () => {
    expect(numberCardLabel(1248, "mk")).toBe("#1.248");
    expect(numberCardLabel(1248, "en")).toBe("#1,248");
  });

  it("has no separator below a thousand", () => {
    expect(numberCardLabel(7, "mk")).toBe("#7");
    expect(numberCardLabel(999, "en")).toBe("#999");
  });

  it("groups every three digits", () => {
    expect(numberCardLabel(12345, "mk")).toBe("#12.345");
    expect(numberCardLabel(1234567, "en")).toBe("#1,234,567");
  });
});

describe("numberCardFileName", () => {
  it("names the file after the brand and the plain number", () => {
    expect(numberCardFileName(1248)).toBe("penzija-2060-1248.png");
    expect(numberCardFileName(7)).toBe("penzija-2060-7.png");
  });
});

describe("fitFontSize", () => {
  it("keeps the largest size when the text fits", () => {
    // 400 px wide at 100 px: 240 px would be 960 px, inside 1000.
    expect(fitFontSize({ max: 240, measured: 400, at: 100, width: 1000 })).toBe(240);
  });

  it("scales down in proportion when it does not", () => {
    // 5.3 em of text: 800 px is 150 px of type.
    expect(fitFontSize({ max: 240, measured: 530, at: 100, width: 800 })).toBe(150);
  });

  it("rounds down to a whole pixel, so the text is never wider than the room", () => {
    expect(fitFontSize({ max: 240, measured: 530, at: 100, width: 799 })).toBe(150);
  });
});
