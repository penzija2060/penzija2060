import { asc, eq, max, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

import type { AnyDb } from "@/db/atomic.server";
import { roadmapItems } from "@/db/schema";
import { sourceById } from "@/features/sources/data/sources";
import { isDay } from "@/lib/day";
import { RuleError } from "@/lib/rules";

import type { RoadmapSeedItem } from "./data/seed";
import { DEMAND_STATUSES, MILESTONE_STATUSES, type RoadmapItem, type RoadmapKind } from "./types";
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

export type RoadmapSnapshot = {
  milestones: RoadmapItem[];
  demands: RoadmapItem[];
  // When the latest status changed, as an ISO timestamp; null while the table is empty.
  updatedAt: string | null;
};

/**
 * Both kinds and `lastUpdated` from ONE query, for the pages that show the whole roadmap: on EAS
 * Hosting every query is a subrequest of the Worker, and a request is allowed ten.
 */
export async function roadmapSnapshot(db: AnyDb): Promise<RoadmapSnapshot> {
  const rows = await db
    .select()
    .from(roadmapItems)
    .orderBy(asc(roadmapItems.lane), asc(roadmapItems.order));
  const of = (kind: RoadmapKind) => rows.filter((row) => row.kind === kind).map(toRoadmapItem);
  const latest = rows.reduce<Date | null>(
    (max, row) => (max === null || row.updatedAt > max ? row.updatedAt : max),
    null,
  );
  return {
    milestones: of("milestone"),
    demands: of("demand"),
    updatedAt: latest?.toISOString() ?? null,
  };
}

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

/**
 * What a reviewer may change on an item. A field that is absent stays as it is; `null` clears the
 * progress or the date. `progress` is a count towards the item's `target` (1.000 supporters, 10
 * organisations), not a percentage.
 */
export type StatusPatch = { status?: string; progress?: number | null; date?: string | null };

// The most an `integer` column holds.
const MAX_PROGRESS = 2_147_483_647;

/**
 * Sets the given fields of the item `key`, moves its `updated_at` to now (the date the page shows
 * as "updated") and records who did it in `updated_by`: the review account's name, required, since
 * a status is a public claim ("done", "partial") and the date alone does not say who made it. An
 * empty name is a bug of the caller (a plain `Error`), as in `decideEndorsement`. The status must be one of the item's own kind (a milestone is done,
 * current, next or later; a demand none, draft, partial, here or proposal), the progress a whole
 * number from 0 up or null, the date a day ("yyyy-mm-dd") or null. A rule broken is a `RuleError`
 * (`item_unknown`, `empty_patch`, `status_invalid`, `progress_invalid`, `date_invalid`) and nothing
 * is written: an empty patch would only claim an update that changed nothing.
 */
export async function setStatus(
  db: AnyDb,
  key: string,
  patch: StatusPatch,
  updatedBy: string,
): Promise<void> {
  const { status, progress, date } = patch;
  const reviewer = updatedBy.trim();
  if (reviewer === "") throw new Error("setStatus: the reviewer is required");
  if (status === undefined && progress === undefined && date === undefined) {
    throw new RuleError("empty_patch", "setStatus: nothing to change");
  }
  if (progress !== undefined && progress !== null) {
    if (!Number.isInteger(progress) || progress < 0 || progress > MAX_PROGRESS) {
      throw new RuleError("progress_invalid", "setStatus: the progress is a whole number from 0");
    }
  }
  if (date !== undefined && date !== null && !isDay(date)) {
    throw new RuleError("date_invalid", "setStatus: the date must be yyyy-mm-dd");
  }

  // One read: the kind decides which statuses the item may have.
  const [item] = await db
    .select({ kind: roadmapItems.kind })
    .from(roadmapItems)
    .where(eq(roadmapItems.key, key));
  if (!item) throw new RuleError("item_unknown", "setStatus: no such item");
  if (status !== undefined) {
    const allowed: readonly string[] =
      item.kind === "milestone" ? MILESTONE_STATUSES : DEMAND_STATUSES;
    if (!allowed.includes(status)) {
      throw new RuleError("status_invalid", "setStatus: not a status of this kind of item");
    }
  }

  const updated = await db
    .update(roadmapItems)
    .set({
      ...(status === undefined ? {} : { status }),
      ...(progress === undefined ? {} : { progress }),
      ...(date === undefined ? {} : { date }),
      updatedAt: sql`now()`,
      updatedBy: reviewer,
    })
    .where(eq(roadmapItems.key, key))
    .returning({ id: roadmapItems.id });
  // The item was there a moment ago; it is only gone if a re-seed or a delete raced this call.
  if (updated.length === 0) throw new RuleError("item_unknown", "setStatus: no such item");
}

/** When the latest status changed, as an ISO timestamp; null while the table is empty. */
export async function lastUpdated(db: AnyDb): Promise<string | null> {
  const [row] = await db.select({ latest: max(roadmapItems.updatedAt) }).from(roadmapItems);
  return row?.latest?.toISOString() ?? null;
}
