// Copies the site's fonts from Fontsource into public/fonts and writes public/fonts/fonts.css:
//   pnpm fonts
// Served from our own domain so visitors' browsers never contact Google Fonts. Re-run after
// changing the weights below or upgrading the @fontsource packages; the output is committed.
//
// Besides the real faces it writes one fallback face per family and weight, "<Family> Fallback":
// a system font (Arial, Courier New) scaled and re-metricked to occupy the same space as the web
// font, so the swap that `font-display: swap` allows moves nothing. The theme's font stacks name
// them right after the real family (src/theme/theme.ts). Three numbers per face:
//   size-adjust       the web font's average advance width over the fallback's, so a line holds the
//                     same text in both
//   ascent/descent/line-gap-override
//                     the web font's own vertical metrics (read from its woff2 file), divided by
//                     size-adjust because the overrides are applied before the scaling
// Average widths come from @capsizecss/metrics (letters weighted by how often they occur), except
// for Unbounded, which only ever sets digits (the brand number): its digits are measured in the
// file itself. The fallback side uses the same package, and Arial's digit width, 1139/2048 em.
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import * as fontkit from "fontkit";

type Fallback = {
  // The system font the metrics are measured against, and the capsize entry for it.
  name: string;
  capsize: string;
  // Advance of a digit in em (all digits share one width in Arial and Courier New).
  digit: number;
  // `local()` names of the regular and the bold cut: the system font itself, then the open
  // fonts that are metric clones of it (Linux, ChromeOS).
  regular: string[];
  bold: string[];
};

const SANS: Fallback = {
  name: "Arial",
  capsize: "arial",
  digit: 1139 / 2048,
  regular: ["Arial", "ArialMT", "Liberation Sans", "Arimo"],
  bold: ["Arial Bold", "Arial-BoldMT", "Liberation Sans Bold", "Arimo Bold"],
};
const MONO: Fallback = {
  name: "Courier New",
  capsize: "courierNew",
  digit: 1229 / 2048,
  regular: ["Courier New", "CourierNewPSMT", "Liberation Mono", "Cousine"],
  bold: ["Courier New Bold", "CourierNewPS-BoldMT", "Liberation Mono Bold", "Cousine Bold"],
};

const FAMILIES = [
  {
    pkg: "onest",
    family: "Onest",
    capsize: "onest",
    weights: [400, 500, 600, 700, 800],
    fallback: SANS,
    measure: "text",
  },
  {
    pkg: "jetbrains-mono",
    family: "JetBrains Mono",
    capsize: "jetBrainsMono",
    weights: [500, 700],
    fallback: MONO,
    measure: "text",
  },
  {
    pkg: "unbounded",
    family: "Unbounded",
    capsize: "unbounded",
    weights: [700, 900],
    fallback: SANS,
    measure: "digits",
  },
] as const;
// From this weight up the fallback is the bold cut of the system font.
const BOLD_FROM = 600;
// What the real faces do while their file loads. `swap` shows the fallback at once and replaces it
// when the file arrives; the fallback faces make that replacement nearly invisible, but a line that
// breaks differently in the two fonts still moves what is below it (measured, see the task 10b
// report). `optional` never replaces a fallback that was already shown, so it moves nothing at
// all, at the price that a first visit on a slow connection keeps the fallback font until the next
// page load.
const FONT_DISPLAY = "swap";
// Macedonian, plus Latin for English and transliterated names.
const SUBSETS = ["cyrillic", "cyrillic-ext", "latin", "latin-ext"];

const root = join(dirname(new URL(import.meta.url).pathname), "..");
const out = join(root, "public/fonts");

type CapsizeMetrics = { unitsPerEm: number; xWidthAvg: number };

const capsize = async (name: string, cut: string | number): Promise<CapsizeMetrics> => {
  const module = (await import(`@capsizecss/metrics/${name}/${cut}`)) as {
    default: CapsizeMetrics;
  };
  return module.default;
};

type FileMetrics = {
  ascent: number;
  descent: number;
  lineGap: number;
  unitsPerEm: number;
  // Mean advance of the digits 0-9, in em.
  digit: number;
};

// What the woff2 file itself says: vertical metrics (hhea) and the width of a digit.
async function readMetrics(file: string): Promise<FileMetrics> {
  const font = fontkit.create(await readFile(file));
  if (!("glyphForCodePoint" in font)) throw new Error(`${file}: a font collection`);
  const widths = Array.from(
    { length: 10 },
    (_, digit) => font.glyphForCodePoint(0x30 + digit).advanceWidth,
  );
  return {
    ascent: font.ascent,
    descent: -font.descent,
    lineGap: font.lineGap,
    unitsPerEm: font.unitsPerEm,
    digit: widths.reduce((sum, width) => sum + width, 0) / widths.length / font.unitsPerEm,
  };
}

// The fallback face of one family and weight: the system font, scaled so its average advance equals
// the web font's, with the web font's vertical metrics. It covers exactly the characters the web
// font's files cover (`ranges`, their unicode-range values): anything else ("≈", "→") never was the
// web font's to draw, and still goes to the system fonts after it at their own size, as before.
async function fallbackFace(
  { pkg, family, capsize: capsizeName, fallback, measure }: (typeof FAMILIES)[number],
  weight: number,
  dir: string,
  ranges: string[],
): Promise<string> {
  const metrics = await readMetrics(join(dir, "files", `${pkg}-latin-${weight}-normal.woff2`));
  const average = async (name: string, cut: string | number) => {
    const { xWidthAvg, unitsPerEm } = await capsize(name, cut);
    return xWidthAvg / unitsPerEm;
  };
  const own =
    measure === "digits"
      ? metrics.digit
      : await average(capsizeName, weight === 400 ? "regular" : weight);
  const system =
    measure === "digits"
      ? fallback.digit
      : await average(fallback.capsize, weight >= BOLD_FROM ? 700 : "regular");

  const sizeAdjust = own / system;
  const percent = (value: number) => `${(value * 100).toFixed(2)}%`;
  const local = (weight >= BOLD_FROM ? fallback.bold : fallback.regular)
    .map((name) => `local('${name}')`)
    .join(", ");
  return [
    `/* ${pkg}-fallback-${weight}-normal (${fallback.name}) */`,
    "@font-face {",
    `  font-family: '${family} Fallback';`,
    "  font-style: normal;",
    `  font-weight: ${weight};`,
    `  src: ${local};`,
    `  unicode-range: ${ranges.join(",")};`,
    `  size-adjust: ${percent(sizeAdjust)};`,
    `  ascent-override: ${percent(metrics.ascent / metrics.unitsPerEm / sizeAdjust)};`,
    `  descent-override: ${percent(metrics.descent / metrics.unitsPerEm / sizeAdjust)};`,
    `  line-gap-override: ${percent(metrics.lineGap / metrics.unitsPerEm / sizeAdjust)};`,
    "}",
  ].join("\n");
}

async function main() {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const blocks: string[] = [];
  const fallbacks: string[] = [];
  for (const entry of FAMILIES) {
    const { pkg, weights } = entry;
    const dir = join(root, "node_modules/@fontsource", pkg);
    for (const weight of weights) {
      const css = await readFile(join(dir, `${weight}.css`), "utf8");
      const ranges: string[] = [];
      for (const block of css.split(/(?=\/\* )/)) {
        const subset = SUBSETS.find((name) => block.startsWith(`/* ${pkg}-${name}-${weight}-`));
        const file = block.match(/url\(\.\/files\/([^)]+\.woff2)\)/)?.[1];
        if (!subset || !file) continue;
        await copyFile(join(dir, "files", file), join(out, file));
        const range = block.match(/unicode-range: ([^;]+);/)?.[1];
        if (range) ranges.push(range);
        // woff2 only: every browser that runs the site supports it.
        blocks.push(
          block
            .replace(/src: [^;]+;/, `src: url(/fonts/${file}) format('woff2');`)
            .replace(/font-display: \w+;/, `font-display: ${FONT_DISPLAY};`)
            .trim(),
        );
      }
      fallbacks.push(await fallbackFace(entry, weight, dir, ranges));
    }
  }
  await writeFile(join(out, "fonts.css"), `${[...blocks, ...fallbacks].join("\n\n")}\n`);
  console.log(`${blocks.length} font files, ${fallbacks.length} fallback faces → public/fonts`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
