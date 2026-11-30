import { numberSizes } from "../utils/numberSize";

describe("numberSizes", () => {
  it.each([
    [0, { xs: 72, md: 96 }],
    [7, { xs: 72, md: 96 }],
    [1248, { xs: 72, md: 96 }],
    [9999, { xs: 72, md: 96 }],
    [10_000, { xs: 56, md: 96 }],
    [99_999, { xs: 56, md: 96 }],
    [100_000, { xs: 48, md: 96 }],
    [999_999, { xs: 48, md: 96 }],
    [1_000_000, { xs: 40, md: 72 }],
    [12_345_678, { xs: 40, md: 72 }],
  ])("sizes #%d as %j", (supporterNumber, sizes) => {
    expect(numberSizes(supporterNumber)).toEqual(sizes);
  });

  it("never gets larger as the number gets longer, at either breakpoint", () => {
    const lengths = [1, 12, 123, 1234, 12_345, 123_456, 1_234_567, 12_345_678];
    const sizes = lengths.map(numberSizes);
    for (let index = 1; index < sizes.length; index += 1) {
      expect(sizes[index]?.xs ?? 0).toBeLessThanOrEqual(sizes[index - 1]?.xs ?? 0);
      expect(sizes[index]?.md ?? 0).toBeLessThanOrEqual(sizes[index - 1]?.md ?? 0);
    }
  });

  it("keeps the 72 px phone and 96 px desktop size the page always had, up to four digits", () => {
    expect(numberSizes(1247)).toEqual({ xs: 72, md: 96 });
  });
});
