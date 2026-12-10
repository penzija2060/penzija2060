// The milestones whose progress is a number the site already counts, so /patot never disagrees with
// the home page: the loader fills their `progress` from the live counts and ignores what the table
// stored for them. Keys are `milestone-<order>` in the seed (`ROADMAP_SEED`): 2 is "1.000
// supporters with a number", 4 is "10 organisations signed the agreement", 5 is "61 of 120 MPs on
// record" (a test checks each key against its target).
export type LiveSource = "supporters" | "organisations" | "mps";

export const LIVE_PROGRESS: Record<string, LiveSource> = {
  "milestone-2": "supporters",
  "milestone-4": "organisations",
  "milestone-5": "mps",
};

export const UPDATED = "2026-12-10";
