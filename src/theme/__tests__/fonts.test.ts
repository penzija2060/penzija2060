import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { fontPreloads } from "@/theme/fontPreloads";
import { lightTheme } from "@/theme/theme";

// public/fonts/fonts.css is written by scripts/fonts.ts (pnpm fonts) and committed. The faces are
// `font-display: optional`, so a font that is late is never swapped in; what a slow first visit
// shows is the fallback, and every web font the theme names needs its scaled fallback face there,
// so that text takes about the room the real font would (CLAUDE.md, "No layout shift").
const css = readFileSync(join(process.cwd(), "public/fonts/fonts.css"), "utf8");
const faces = css.match(/@font-face \{[^}]*\}/g) ?? [];

const declaration = (face: string, name: string) =>
  face.match(new RegExp(`^\\s*${name}: ([^;]+);`, "m"))?.[1];
const family = (face: string) => declaration(face, "font-family")?.replaceAll("'", "");

// The stack's family names, unquoted, in order.
const names = (stack: string) => stack.split(",").map((name) => name.trim().replaceAll("'", ""));

// The web fonts of the theme: each stack's first name, and the weights the real faces ship.
const webFonts = [
  ...new Set(Object.values(lightTheme.fonts).map((stack) => names(stack)[0] ?? "")),
];

test("the theme names at least the three web fonts", () => {
  expect(webFonts).toEqual(["Onest", "JetBrains Mono", "Unbounded"]);
});

test.each(webFonts)("%s: the stacks name its fallback face right after it", (name) => {
  for (const stack of Object.values(lightTheme.fonts)) {
    const list = names(stack);
    const at = list.indexOf(name);
    if (at !== -1) expect(list[at + 1]).toBe(`${name} Fallback`);
  }
});

test.each(webFonts)("%s: every weight of the real font has a complete fallback face", (name) => {
  const real = faces.filter((face) => family(face) === name);
  const weights = [...new Set(real.map((face) => declaration(face, "font-weight")))];
  expect(weights.length).toBeGreaterThan(0);

  for (const weight of weights) {
    const fallback = faces.find(
      (face) => family(face) === `${name} Fallback` && declaration(face, "font-weight") === weight,
    );
    expect(fallback).toBeDefined();
    const text = fallback ?? "";
    expect(declaration(text, "src")).toMatch(/^local\(/);
    // It stands in for the real font's characters only: whatever the real font's files cover is
    // in its range, so "≈" and the like still reach the system fonts at their own size.
    const range = declaration(text, "unicode-range") ?? "";
    for (const face of real) {
      if (declaration(face, "font-weight") === weight) {
        expect(range).toContain(declaration(face, "unicode-range") ?? "missing");
      }
    }
    for (const descriptor of [
      "size-adjust",
      "ascent-override",
      "descent-override",
      "line-gap-override",
    ]) {
      // A percentage: present, numeric, and not a placeholder.
      expect(declaration(text, descriptor)).toMatch(/^\d+(\.\d+)?%$/);
    }
    // Scaled to the web font's width, not to something unrelated: a fallback far from 1 would
    // mean the metrics were read from the wrong font.
    const adjust = Number.parseFloat(declaration(text, "size-adjust") ?? "0");
    expect(adjust).toBeGreaterThan(90);
    expect(adjust).toBeLessThan(160);
  }
});

test("the real faces are font-display: optional, so a late font is never swapped in", () => {
  const real = faces.filter((face) => !family(face)?.endsWith(" Fallback"));
  expect(real.length).toBeGreaterThan(0);
  for (const face of real) expect(declaration(face, "font-display")).toBe("optional");
});

test("every web stack ends in a generic family", () => {
  for (const stack of Object.values(lightTheme.fonts)) {
    expect(names(stack).at(-1)).toMatch(/^(sans-serif|serif|monospace)$/);
  }
});

// With `optional` a file that is not preloaded is not there in time to be used, so the preloads
// are every file the pages of a language need, and each one has to exist and be declared.
describe.each(["mk", "en"] as const)("the %s pages' font preloads", (language) => {
  const files = fontPreloads[language];

  it("are woff2 files that exist and that a real face declares", () => {
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(existsSync(join(process.cwd(), "public", file))).toBe(true);
      expect(css).toContain(`url(${file})`);
    }
    expect(new Set(files).size).toBe(files.length);
  });

  it("include the body and heading weights of Onest in the subset the language is written in", () => {
    const subset = language === "mk" ? "cyrillic" : "latin";
    for (const weight of [400, 800]) {
      expect(files).toContain(`/fonts/onest-${subset}-${weight}-normal.woff2`);
    }
  });
});

// The weights the code asks for, read from the source: Onest ships 400 (the default) and every
// weight from 500 to 800 the code uses, Unbounded the 900 of the brand number, so the CSS and the
// preload lists carry nothing the pages do not use, and the code cannot ask for a weight the
// fonts lack.
function usedWeights(dir: string): Set<number> {
  const weights = new Set<number>();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "__tests__") for (const w of usedWeights(path)) weights.add(w);
    } else if (/\.tsx?$/.test(entry.name)) {
      const source = readFileSync(path, "utf8");
      for (const match of source.matchAll(
        /fontWeight:\s*\(?\s*(?:\w+\s*\?\s*)?"?(\d{3})"?(?:\s*:\s*"?(\d{3})"?)?/g,
      )) {
        for (const value of [match[1], match[2]]) if (value) weights.add(Number(value));
      }
    }
  }
  return weights;
}

const shippedWeights = (name: string) =>
  [
    ...new Set(
      faces
        .filter((face) => family(face) === name)
        .map((face) => Number(declaration(face, "font-weight"))),
    ),
  ].sort((a, b) => a - b);

test("the fonts ship the weights the code uses, and no others", () => {
  const used = usedWeights(join(process.cwd(), "src"));
  expect(used.size).toBeGreaterThan(0);
  const between = (low: number, high: number) =>
    [...used].filter((weight) => weight >= low && weight <= high);

  expect(shippedWeights("Onest")).toEqual([400, ...between(500, 800).sort((a, b) => a - b)]);
  expect(shippedWeights("Unbounded")).toEqual(between(900, 900));
  // JetBrains Mono has no 400: text that asks for it gets the 500, and 700 is the bold.
  expect(shippedWeights("JetBrains Mono")).toEqual([500, 700]);
});
