import type { Tone } from "@/theme/theme";

import type { RoadmapKind } from "../types";

// One meaning per tone: oxblood = no progress, copper = in draft, partial, now, teal = here, done,
// neutral = a proposal or what comes later. A status the code does not know is neutral, never a
// colour that claims something.
const TONES: Record<RoadmapKind, Record<string, Tone>> = {
  demand: { none: "bad", draft: "mid", partial: "mid", here: "good", proposal: "neutral" },
  milestone: { current: "mid", done: "good", next: "neutral", later: "neutral" },
};

export const statusTone = (kind: RoadmapKind, status: string): Tone =>
  TONES[kind][status] ?? "neutral";
