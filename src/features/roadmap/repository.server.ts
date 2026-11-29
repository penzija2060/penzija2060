import { asc, eq, max, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

import type { AnyDb } from "@/db/atomic.server";
import { roadmapItems } from "@/db/schema";
import { sourceById } from "@/features/sources/data/sources";

import type { RoadmapSeedItem } from "./data/seed";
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

// The value an INSERT proposed for a column, which ON CONFLICT DO UPDATE can read as `excluded`.
const proposed = (column: PgColumn) => sql.raw(`excluded."${column.name}"`);

/**
 * Inserts the seed's items and updates the ones already there, by `key`, in one statement. Only
 * what the seed writes is updated (kind, lane, order, titles, texts, target, source URL), so a
 * corrected title reaches an existing row. `status`, `progress`, `date` and `updated_at` are what
 * the review page sets, and an existing row keeps them. A new row starts from the seed's status.
 * Returns the number of items written, which is the seed's length.
 */
export async function upsertSeed(db: AnyDb, items: RoadmapSeedItem[]): Promise<number> {
  if (items.length === 0) return 0;
  const written = await db
    .insert(roadmapItems)
    .values(
      items.map((item) => ({
        key: item.key,
        kind: item.kind,
        lane: item.lane,
        order: item.order,
        titleMk: item.title.mk,
        titleEn: item.title.en,
        textMk: item.text.mk,
        textEn: item.text.en,
        status: item.status,
        target: item.kind === "milestone" ? (item.target ?? null) : null,
        progress: item.kind === "milestone" ? (item.progress ?? null) : null,
        date: item.kind === "milestone" ? (item.date ?? null) : null,
        sourceUrl: sourceById(item.sourceIds[0] ?? "")?.url ?? null,
      })),
    )
    .onConflictDoUpdate({
      target: roadmapItems.key,
      set: {
        kind: proposed(roadmapItems.kind),
        lane: proposed(roadmapItems.lane),
        order: proposed(roadmapItems.order),
        titleMk: proposed(roadmapItems.titleMk),
        titleEn: proposed(roadmapItems.titleEn),
        textMk: proposed(roadmapItems.textMk),
        textEn: proposed(roadmapItems.textEn),
        target: proposed(roadmapItems.target),
        sourceUrl: proposed(roadmapItems.sourceUrl),
      },
    })
    .returning({ id: roadmapItems.id });
  return written.length;
}

type StatusPatch = { status?: string; progress?: number; date?: string };

/**
 * Sets the given fields of the item `key` and moves its `updated_at` to now, which is the date the
 * page shows as "updated". Returns false when there is no such item, and for an empty patch (which
 * would only claim an update that changed nothing).
 */
export async function setStatus(db: AnyDb, key: string, patch: StatusPatch): Promise<boolean> {
  const { status, progress, date } = patch;
  if (status === undefined && progress === undefined && date === undefined) return false;
  const updated = await db
    .update(roadmapItems)
    .set({
      ...(status === undefined ? {} : { status }),
      ...(progress === undefined ? {} : { progress }),
      ...(date === undefined ? {} : { date }),
      updatedAt: sql`now()`,
    })
    .where(eq(roadmapItems.key, key))
    .returning({ id: roadmapItems.id });
  return updated.length > 0;
}

/** When the latest status changed, as an ISO timestamp; null while the table is empty. */
export async function lastUpdated(db: AnyDb): Promise<string | null> {
  const [row] = await db.select({ latest: max(roadmapItems.updatedAt) }).from(roadmapItems);
  return row?.latest?.toISOString() ?? null;
}
