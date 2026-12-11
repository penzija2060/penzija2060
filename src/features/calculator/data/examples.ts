import { compare, type Comparison } from "../model";
import { latestUpdated } from "@/lib/updated";

import { UPDATED as ASSUMPTIONS_UPDATED } from "./assumptions";
import { PRESETS, UPDATED as PRESETS_UPDATED, type Preset, type PresetKey } from "./presets";

export const UPDATED = "2026-12-11";

// The date a worked figure stands for: the figures come from the presets, the assumptions and the
// examples themselves, so the note carries the latest of the three.
export const examplesUpdated = (): string =>
  latestUpdated(ASSUMPTIONS_UPDATED, PRESETS_UPDATED, UPDATED);

// The cases the page works out in its server HTML, so a reader that does not run JavaScript sees
// real numbers: three ages on the average salary, and the minimum salary at thirty.
export const EXAMPLE_CASES: { age: number; preset: PresetKey }[] = [
  { age: 25, preset: "average" },
  { age: 35, preset: "average" },
  { age: 45, preset: "average" },
  { age: 30, preset: "minimum" },
];

export function workedExamples(): { age: number; preset: Preset; comparison: Comparison }[] {
  return EXAMPLE_CASES.flatMap(({ age, preset: key }) => {
    const preset = PRESETS.find((p) => p.key === key);
    return preset ? [{ age, preset, comparison: compare({ age, salary: preset.salary }) }] : [];
  });
}
