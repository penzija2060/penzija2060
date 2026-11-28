import { asc, eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { roadmapItems } from "@/db/schema";

import type { RoadmapItem, RoadmapKind } from "./types";
import { toRoadmapItem } from "./utils/items";

// "Now" sorts before "later" because the `roadmap_lane` enum is declared in that order.
async function itemsOfKind(db: AnyDb, kind: RoadmapKind): Promise<RoadmapItem[]> {
  const rows = await db
    .select()
    .from(roadmapItems)
    .where(eq(roadmapItems.kind, kind))
    .orderBy(asc(roadmapItems.lane), asc(roadmapItems.order));
  return rows.map(toRoadmapItem);
}

/** The demands (Сега, Потоа) with their status, in lane and display order. */
export const demands = (db: AnyDb): Promise<RoadmapItem[]> => itemsOfKind(db, "demand");

/** The milestones, in lane and display order. */
export const milestones = (db: AnyDb): Promise<RoadmapItem[]> => itemsOfKind(db, "milestone");
