import { lightTheme, tones, type Tone } from "@/theme/theme";

const { colors } = lightTheme;

// The WCAG 2.x contrast ratio between two `#RRGGBB` colours (relative luminance, sRGB).
function channel(hex: string, start: number): number {
  const value = parseInt(hex.slice(start, start + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

// WCAG AA for normal text.
const AA = 4.5;

const pairs: [string, string, string][] = [
  ["body on card", colors.body, colors.card],
  ["body on the table head", colors.body, colors.tableHead],
  // The MPs table's column headers and the count beside a party's name.
  ["muted on the table head", colors.muted, colors.tableHead],
  ["ink on the table head", colors.ink, colors.tableHead],
  ["ink on background", colors.ink, colors.background],
  ["ink on card", colors.ink, colors.card],
  // The assumptions list: the sources' links are `primary` on the white card, their dates `muted`.
  ["primary on card", colors.primary, colors.card],
  ["muted on card", colors.muted, colors.card],
  ["muted on background", colors.muted, colors.background],
  // The hint in the join form's email box and in the review page's text boxes (`placeholderTextColor`
  // in JoinForm and review/Field): the box is a white card, and a hint is text. `faint` is not for
  // text: on white it is about 2.7:1.
  ["muted as the placeholder on a white text box", colors.muted, colors.card],
  ["onPrimary on primary", colors.onPrimary, colors.primary],
  ["onPrimaryMuted on primary", colors.onPrimaryMuted, colors.primary],
  ["good ink on background", tones.good.ink, colors.background],
  // The "instead" box on the step pages is the teal surface; its source list has `primary` links,
  // `muted` dates and `ink` text.
  ["primary on good surface", colors.primary, tones.good.surface],
  ["muted on good surface", colors.muted, tones.good.surface],
  ["ink on good surface", colors.ink, tones.good.surface],
  ...(Object.keys(tones) as Tone[]).map((tone): [string, string, string] => [
    `${tone} ink on ${tone} surface`,
    tones[tone].ink,
    tones[tone].surface,
  ]),
];

test("contrastRatio follows the WCAG definition", () => {
  expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
  expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
  expect(contrastRatio("#777777", "#FFFFFF")).toBeCloseTo(4.48, 2);
});

test.each(pairs)("%s is at least 4.5:1", (_name, foreground, background) => {
  expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(AA);
});

// WCAG 1.4.11 (non-text contrast) for the edge of a text input.
const NON_TEXT = 3;

test.each([
  ["lineStrong on card", colors.lineStrong, colors.card],
  ["lineStrong on background", colors.lineStrong, colors.background],
])("%s is at least 3:1", (_name, foreground, background) => {
  expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(NON_TEXT);
});
