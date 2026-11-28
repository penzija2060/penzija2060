import { breakpoints, lightTheme, tones } from "@/theme/theme";

test("breakpoints match the spec", () => {
  expect(breakpoints).toEqual({ xs: 0, sm: 561, md: 721, lg: 1025, xl: 1360 });
});

test("tones carry one meaning each", () => {
  expect(tones.bad.mark).toBe("#8E1F23");
  expect(tones.mid.ink).toBe("#7A4114");
  expect(tones.good.surface).toBe("#DFF2EC");
  expect(tones.neutral.ink).toBe("#44494F");
});

test("spacing scale and column", () => {
  expect(Object.values(lightTheme.space)).toEqual([4, 8, 12, 16, 24, 32, 48, 64]);
  expect(lightTheme.layout.maxWidth).toBe(1240);
});
