import { formatNumber } from "@/i18n/format";
import { languages, type LocalizedText } from "@/i18n/languages";

export type PresetKey = "minimum" | "average" | "high";

export type Preset = { key: PresetKey; salary: number; label: LocalizedText; sourceIds: string[] };

const label = (mk: string, en: string, salary: number): LocalizedText => ({
  mk: `${mk} ${formatNumber(salary, languages.mk.separators)}`,
  en: `${en} ${formatNumber(salary, languages.en.separators)}`,
});

// The three salaries the calculator offers as chips (spec section 8). The first two are sourced;
// the third is a round number and its label says so.
export const PRESETS: Preset[] = [
  {
    key: "minimum",
    salary: 34570,
    label: label("минимална", "minimum", 34570),
    sourceIds: ["ujp-bases-2026"],
  },
  {
    key: "average",
    salary: 72500,
    label: label("просечна", "average", 72500),
    sourceIds: ["sso-wages-2026"],
  },
  { key: "high", salary: 120000, label: label("пример", "example", 120000), sourceIds: [] },
];

export const UPDATED = "2026-12-10";
