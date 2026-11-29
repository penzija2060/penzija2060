import i18n from "@/i18n";
import type { Language } from "@/i18n/languages";

import {
  DEMAND_STATUSES,
  isDemandStatus,
  isMilestoneStatus,
  MILESTONE_STATUSES,
  type RoadmapKind,
} from "../types";

/** The statuses an item of `kind` may have, in the order a reviewer reads them. */
export const statusesFor = (kind: RoadmapKind): string[] =>
  kind === "milestone" ? [...MILESTONE_STATUSES] : [...DEMAND_STATUSES];

/**
 * The word for a status ("во тек", "in draft"). Takes the language rather than reading a hook, so a
 * loader, the review page or a test can call it. A status of the other kind, or one the code does
 * not know, comes back as it is stored: never another kind's word.
 */
export function statusLabel(kind: RoadmapKind, status: string, language: Language): string {
  const t = i18n.getFixedT(language);
  if (kind === "demand") {
    return isDemandStatus(status) ? t(`path.demandStatus.${status}`) : status;
  }
  return isMilestoneStatus(status) ? t(`path.milestoneStatus.${status}`) : status;
}
