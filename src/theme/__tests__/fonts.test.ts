import { readFileSync } from "node:fs";
import { join } from "node:path";

import { lightTheme } from "@/theme/theme";

// public/fonts/fonts.css is written by scripts/fonts.ts (pnpm fonts) and committed. Every web font
// the theme names needs its metric-matched fallback face there, or the swap to the real font moves
// the page (docs: "Rendering model", no layout shift).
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

test("the real faces show text at once: swap or optional, never block or auto", () => {
  const real = faces.filter((face) => !family(face)?.endsWith(" Fallback"));
  expect(real.length).toBeGreaterThan(0);
  for (const face of real) expect(declaration(face, "font-display")).toMatch(/^(swap|optional)$/);
});
