import type { RoadmapItem as RoadmapRow } from "@/db/schema";

import { LIVE_PROGRESS, type LiveSource } from "../data/live";
import type { RoadmapItem } from "../types";

// A `roadmap_items` row as a page item: the two languages become one `LocalizedText` each, and a
// column that is null is left out (so the item is plain JSON a loader can return).
export const toRoadmapItem = (row: RoadmapRow): RoadmapItem => ({
  key: row.key,
  kind: row.kind,
  lane: row.lane,
  order: row.order,
  title: { mk: row.titleMk, en: row.titleEn },
  text: { mk: row.textMk, en: row.textEn },
  status: row.status,
  ...(row.target === null ? {} : { target: row.target }),
  ...(row.progress === null ? {} : { progress: row.progress }),
  ...(row.date === null ? {} : { date: row.date }),
  ...(row.sourceUrl === null ? {} : { sourceUrl: row.sourceUrl }),
});

const LANE_ORDER: Record<RoadmapItem["lane"], number> = { now: 0, later: 1 };

// "Now" before "later", then by `order`: the order the database query returns.
export const byLaneAndOrder = (a: RoadmapItem, b: RoadmapItem): number =>
  LANE_ORDER[a.lane] - LANE_ORDER[b.lane] || a.order - b.order;

export type LiveCounts = Record<LiveSource, number>;

// The milestones that track a live count (`LIVE_PROGRESS`) take it as their progress, whatever the
// table stored; every other item is returned as it is.
export const withLiveProgress = (items: RoadmapItem[], counts: LiveCounts): RoadmapItem[] =>
  items.map((item) => {
    const source = LIVE_PROGRESS[item.key];
    return source === undefined ? item : { ...item, progress: counts[source] };
  });
