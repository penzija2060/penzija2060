// The share cards, as satori layouts (`pnpm share:render` turns them into the PNGs in
// public/share/): the default card of each language (1200×630), one card per step and language
// (1200×630) and the background of the supporter number card (1080×1080), whose number is drawn
// in the visitor's browser (src/features/supporters/utils/numberCard.ts).
//
// satori lays out plain style objects, not Unistyles, so this is the one place that styles with
// the theme's token VALUES (read from src/theme/theme.ts, never copied) instead of its stylesheets.
// Fonts are the Fontsource .woff files (satori reads woff, not woff2), the same families and
// weights the site ships. The domain below is printed on every card: when it changes (the free
// expo.app domain is the first one), change SITE_HOST and run `pnpm share:render` again.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Font } from "satori";

import { STEPS } from "@/features/recipe/data/steps";
import type { Step } from "@/features/recipe/data/types";
import { sourceById } from "@/features/sources/data/sources";
import { shortCitation } from "@/features/sources/utils/citation";
import { en } from "@/i18n/en";
import { languageCodes, type Language } from "@/i18n/languages";
import { mk } from "@/i18n/mk";
import { lightTheme, tones } from "@/theme/theme";

export const SITE_HOST = "penzija2060.expo.app";

const { colors } = lightTheme;
const trees = { mk, en };

export type Card = {
  // The file in public/share/.
  file: string;
  width: number;
  height: number;
  element: React.ReactElement;
};

const root = join(import.meta.dirname, "../..");

// Cyrillic and Latin are separate files in Fontsource. satori keeps one font per family name,
// weight and style, so each subset is its own family ("Onest Latin", "Onest Cyrillic") and a
// style names both: the Latin file first (digits, punctuation and spaces live there), then the
// Cyrillic one for what it lacks.
const FONT_FILES = [
  { pkg: "onest", name: "Onest", weights: [400, 700, 800] },
  { pkg: "unbounded", name: "Unbounded", weights: [900] },
  { pkg: "jetbrains-mono", name: "JetBrains Mono", weights: [500] },
] as const;
const SUBSETS = ["Latin", "Cyrillic"] as const;

export function loadFonts(): Font[] {
  return FONT_FILES.flatMap(({ pkg, name, weights }) =>
    weights.flatMap((weight) =>
      SUBSETS.map((subset) => ({
        name: `${name} ${subset}`,
        weight,
        style: "normal" as const,
        data: readFileSync(
          join(
            root,
            `node_modules/@fontsource/${pkg}/files/${pkg}-${subset.toLowerCase()}-${weight}-normal.woff`,
          ),
        ),
      })),
    ),
  );
}

const stack = (name: string) => SUBSETS.map((subset) => `${name} ${subset}`).join(", ");
const SANS = stack("Onest");
const DISPLAY = stack("Unbounded");
const MONO = stack("JetBrains Mono");

// "Пензија" in Onest 800 and "2060" in Unbounded 900, on one baseline (the site's Wordmark).
function Wordmark({ size }: { size: number }) {
  const common = { fontSize: size, lineHeight: 1, letterSpacing: -0.02 * size };
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: size * 0.4 }}>
      <div style={{ ...common, fontFamily: SANS, fontWeight: 800, color: colors.ink }}>Пензија</div>
      <div style={{ ...common, fontFamily: DISPLAY, fontWeight: 900, color: tones.good.ink }}>
        2060
      </div>
    </div>
  );
}

function Domain({ size }: { size: number }) {
  return (
    <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: size, color: colors.muted }}>
      {SITE_HOST}
    </div>
  );
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(values[key]));

// The page's one line and the brand line under it: what the home page's hero says.
function DefaultCard({ language }: { language: Language }) {
  const { home } = trees[language];
  return (
    <div
      style={{
        display: "flex",
        width: 1200,
        height: 630,
        boxSizing: "border-box",
        padding: 40,
        backgroundColor: colors.background,
        fontFamily: SANS,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flexGrow: 1,
          padding: "48px 64px",
          backgroundColor: colors.card,
          border: `1px solid ${colors.line}`,
          borderRadius: lightTheme.radius.xl,
        }}
      >
        <Wordmark size={40} />
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              maxWidth: 940,
              fontWeight: 800,
              fontSize: 80,
              lineHeight: 1.06,
              letterSpacing: -1.6,
              color: colors.ink,
            }}
          >
            {home.headlineSentence}
          </div>
          <div
            style={{
              fontFamily: DISPLAY,
              fontWeight: 900,
              fontSize: 80,
              lineHeight: 1,
              letterSpacing: -1.6,
              color: tones.good.ink,
            }}
          >
            {home.headlineDisplay}
          </div>
        </div>
        <Domain size={24} />
      </div>
    </div>
  );
}

// One step: whether Macedonia has taken it (the chip says so in words, and the number takes the
// tone), what it is, the one line that shows it and where that line comes from.
function StepCard({ step, language }: { step: Step; language: Language }) {
  const { recipe } = trees[language];
  const tone = step.done ? tones.bad : tones.good;
  const chip = `${fill(recipe.stepLabel, { n: step.n })} · ${step.done ? recipe.done : recipe.notYet}`;
  const sources = step.summarySourceIds
    .map((id) => sourceById(id))
    .filter((source) => source !== undefined)
    .map((source) => shortCitation(source, language))
    .join(" · ");

  return (
    <div
      style={{
        display: "flex",
        width: 1200,
        height: 630,
        boxSizing: "border-box",
        padding: 40,
        backgroundColor: colors.background,
        fontFamily: SANS,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flexGrow: 1,
          padding: "0 56px 32px",
          backgroundColor: colors.card,
          border: `1px solid ${colors.line}`,
          borderRadius: lightTheme.radius.xl,
        }}
      >
        <div style={{ display: "flex", flexGrow: 1, alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 40 }}>
            <div
              style={{
                display: "flex",
                width: 290,
                flexShrink: 0,
                fontWeight: 800,
                fontSize: 260,
                lineHeight: 0.85,
                letterSpacing: -11,
                color: tone.mark,
              }}
            >
              {String(step.n)}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div
                style={{
                  display: "flex",
                  alignSelf: "flex-start",
                  padding: "7px 18px",
                  borderRadius: lightTheme.radius.pill,
                  backgroundColor: tone.surface,
                  fontWeight: 700,
                  fontSize: 22,
                  lineHeight: 1.2,
                  color: tone.ink,
                }}
              >
                {chip}
              </div>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: 46,
                  lineHeight: 1.1,
                  letterSpacing: -0.9,
                  color: colors.ink,
                }}
              >
                {step.title[language]}
              </div>
              <div style={{ fontWeight: 400, fontSize: 27, lineHeight: 1.35, color: colors.body }}>
                {step.summary[language]}
              </div>
              <div
                style={{
                  fontFamily: MONO,
                  fontWeight: 500,
                  fontSize: 16,
                  lineHeight: 1.4,
                  color: colors.muted,
                }}
              >
                {sources}
              </div>
            </div>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: 16,
            borderTop: `1px solid ${colors.line}`,
          }}
        >
          <Wordmark size={28} />
          <Domain size={20} />
        </div>
      </div>
    </div>
  );
}

// Language-neutral: the wordmark and the domain, with the middle left empty for the number.
function NumberBackground() {
  return (
    <div
      style={{
        display: "flex",
        width: 1080,
        height: 1080,
        boxSizing: "border-box",
        padding: 48,
        backgroundColor: colors.background,
        fontFamily: SANS,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          flexGrow: 1,
          padding: "88px 64px 72px",
          backgroundColor: colors.card,
          border: `1px solid ${colors.line}`,
          borderRadius: 40,
        }}
      >
        <Wordmark size={64} />
        <Domain size={32} />
      </div>
    </div>
  );
}

const suffix = (language: Language) => (language === "en" ? "-en" : "");

// All 23 cards: two default, twenty for the steps, one number background.
export function cards(): Card[] {
  return [
    ...languageCodes.map((language) => ({
      file: `og${suffix(language)}.png`,
      width: 1200,
      height: 630,
      element: <DefaultCard language={language} />,
    })),
    ...STEPS.flatMap((step) =>
      languageCodes.map((language) => ({
        file: `step-${step.n}${suffix(language)}.png`,
        width: 1200,
        height: 630,
        element: <StepCard step={step} language={language} />,
      })),
    ),
    { file: "number-bg.png", width: 1080, height: 1080, element: <NumberBackground /> },
  ];
}
