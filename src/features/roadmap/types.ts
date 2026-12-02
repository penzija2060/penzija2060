import type { JoinFormData } from "@/features/supporters/types";
import type { Language, LocalizedText } from "@/i18n/languages";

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

// The statuses each kind may have, as a scale from nothing to done: the order the review page
// shows them in.
export const MILESTONE_STATUSES = [
  "later",
  "next",
  "current",
  "done",
] as const satisfies readonly MilestoneStatus[];
export const DEMAND_STATUSES = [
  "proposal",
  "none",
  "draft",
  "partial",
  "here",
] as const satisfies readonly DemandStatus[];

export const isDemandStatus = (status: string): status is DemandStatus =>
  (DEMAND_STATUSES as readonly string[]).includes(status);

export const isMilestoneStatus = (status: string): status is MilestoneStatus =>
  (MILESTONE_STATUSES as readonly string[]).includes(status);

// The roadmap page's loader data: plain JSON, in the server HTML and handed to the client as it is.
// `updatedAt` is the latest status change (null while the table is empty); `isSample` marks
// development data, whose numbers are placeholders.
export type PathData = {
  language: Language;
  milestones: RoadmapItem[];
  demands: RoadmapItem[];
  updatedAt: string | null;
  isSample: boolean;
  join: JoinFormData;
};
