import type { LocalizedText } from "@/i18n/languages";

import type { DemandStatus, Lane, MilestoneStatus } from "./data/seed";

export type { DemandStatus, Lane, MilestoneStatus };

export type RoadmapKind = "milestone" | "demand";

// A milestone or a demand as a page shows it: plain data a loader can return as it is. `status` is
// the stored text (a milestone's or a demand's, by `kind`); `isDemandStatus` narrows it.
export type RoadmapItem = {
  key: string;
  kind: RoadmapKind;
  lane: Lane;
  order: number;
  title: LocalizedText;
  text: LocalizedText;
  status: string;
  target?: number;
  progress?: number;
  date?: string;
  sourceUrl?: string;
};

const DEMAND_STATUSES: readonly string[] = ["none", "draft", "partial", "here", "proposal"];

export const isDemandStatus = (status: string): status is DemandStatus =>
  DEMAND_STATUSES.includes(status);
