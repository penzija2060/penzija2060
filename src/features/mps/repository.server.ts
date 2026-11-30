import { and, count, eq, inArray, max, notInArray, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

import { runAtomic, type AnyDb } from "@/db/atomic.server";
import { mpPositions, mps } from "@/db/schema";
import { isWebAddress } from "@/features/allies/utils/host";

import { ASSEMBLY_SEATS } from "./data/assembly";
import type { MpInput, MpRow, PositionInput } from "./types";
import { toMpRows } from "./utils/rows";

// Errors thrown here carry no name and no address: they end up in logs and on the review page.

/**
 * How many members have gone on record in favour: those whose LATEST position is "for" (a new
 * position is a new row, so the latest is the highest id), among active members. `total` is the
 * number of active members, or the 120 seats while the table is empty.
 */
export async function mpTally(db: AnyDb): Promise<{ for: number; total: number }> {
  const latest = db
    .select({ latestId: max(mpPositions.id).as("latest_id") })
    .from(mpPositions)
    .groupBy(mpPositions.mpId)
    .as("latest");

  const [inFavour] = await db
    .select({ total: count() })
    .from(latest)
    .innerJoin(mpPositions, eq(mpPositions.id, latest.latestId))
    .innerJoin(mps, eq(mps.id, mpPositions.mpId))
    .where(and(eq(mps.active, true), eq(mpPositions.position, "for")));

  const [active] = await db.select({ total: count() }).from(mps).where(eq(mps.active, true));

  const activeMps = active?.total ?? 0;
  return { for: inFavour?.total ?? 0, total: activeMps > 0 ? activeMps : ASSEMBLY_SEATS };
}

// The value an INSERT proposed for a column, which ON CONFLICT DO UPDATE can read as `excluded`.
const proposed = (column: PgColumn) => sql.raw(`excluded."${column.name}"`);

/**
 * Writes the members of `data/mps.csv`: a new one is inserted, one already there (by `id`) gets
 * the file's name, party and constituency and is active again, and a member who is in the table
 * but not in the file is set inactive (a seat changed hands; their positions stay, the page and the
 * counts leave them out). One transaction. Returns how many rows the file had and how many members
 * it took off the list. An empty list is refused: it would take everyone off.
 */
export async function upsertMps(
  db: AnyDb,
  rows: MpInput[],
): Promise<{ upserted: number; deactivated: number }> {
  if (rows.length === 0)
    throw new Error("upsertMps: no rows (a file with no members would deactivate all of them)");
  const ids = rows.map((row) => row.id);
  const repeated = ids.find((id, index) => ids.indexOf(id) !== index);
  if (repeated !== undefined) throw new Error(`upsertMps: the id ${repeated} is in the list twice`);

  const dropped = await db
    .select({ id: mps.id })
    .from(mps)
    .where(and(eq(mps.active, true), notInArray(mps.id, ids)));

  await runAtomic(db, [
    db
      .insert(mps)
      .values(rows.map((row) => ({ ...row, active: true })))
      .onConflictDoUpdate({
        target: mps.id,
        set: {
          name: proposed(mps.name),
          party: proposed(mps.party),
          constituency: proposed(mps.constituency),
          active: sql`true`,
        },
      }),
    db
      .update(mps)
      .set({ active: false })
      .where(and(eq(mps.active, true), notInArray(mps.id, ids))),
  ]);
  return { upserted: rows.length, deactivated: dropped.length };
}

/**
 * The active members, each with where they stand now (see `toMpRows`): ordered by party, then name.
 * A member with no row is "no reply". This is the page's list, the CSV's rows and, counted by
 * `tally`, the same numbers as `mpTally` on the home page.
 */
export async function mpsWithLatestPosition(db: AnyDb): Promise<MpRow[]> {
  const [members, positions] = await Promise.all([
    db
      .select({ id: mps.id, name: mps.name, party: mps.party, constituency: mps.constituency })
      .from(mps)
      .where(eq(mps.active, true)),
    // Not the note and not the reviewer: neither is a visitor's business.
    db
      .select({
        id: mpPositions.id,
        mpId: mpPositions.mpId,
        position: mpPositions.position,
        date: mpPositions.date,
        sourceUrl: mpPositions.sourceUrl,
        letterSentAt: mpPositions.letterSentAt,
      })
      .from(mpPositions),
  ]);
  return toMpRows(members, positions);
}

const isDay = (value: string | null): value is string => {
  if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

async function activeMemberCount(db: AnyDb, ids: string[]): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(mps)
    .where(and(inArray(mps.id, ids), eq(mps.active, true)));
  return row?.total ?? 0;
}

/**
 * Appends a position for a member: a new row, never an update, so the history stays and the newest
 * row is the one the page shows. Every position except "no reply" needs a date ("yyyy-mm-dd") and a
 * source address (http or https), because the page links the source and a number or a statement
 * without one is not published. Throws for an unknown or inactive member.
 */
export async function setPosition(db: AnyDb, input: PositionInput): Promise<void> {
  const { mpId, position, date, sourceUrl, note, recordedBy } = input;
  if (position !== "no_reply") {
    if (!sourceUrl || !isWebAddress(sourceUrl) || !URL.canParse(sourceUrl)) {
      throw new Error("setPosition: a source address (http or https) is required");
    }
    if (!isDay(date)) throw new Error("setPosition: a date (yyyy-mm-dd) is required");
  } else if (date !== null && !isDay(date)) {
    throw new Error("setPosition: the date must be yyyy-mm-dd");
  }
  if ((await activeMemberCount(db, [mpId])) !== 1) {
    throw new Error("setPosition: unknown or inactive member");
  }

  await db.insert(mpPositions).values({
    mpId,
    position,
    date,
    sourceUrl: sourceUrl || null,
    note: note || null,
    recordedBy,
  });
}

/**
 * Records that the letter went to these members on `date` ("yyyy-mm-dd", taken as that day in UTC,
 * or a Date): one "no reply" row each, with `letterSentAt`. A member who is already on record gets
 * no row, because a "no reply" row would be the newest and turn their answer back into silence;
 * the page shows the letter date only for those who have not answered. Returns how many rows it
 * appended. Throws, and appends nothing, for an unknown or inactive member.
 */
export async function recordLetter(
  db: AnyDb,
  mpIds: string[],
  date: Date | string,
  recordedBy: string,
): Promise<number> {
  const sentAt = typeof date === "string" ? new Date(`${date}T00:00:00.000Z`) : date;
  if ((typeof date === "string" && !isDay(date)) || Number.isNaN(sentAt.getTime())) {
    throw new Error("recordLetter: the date is not a day");
  }
  const ids = [...new Set(mpIds)];
  if (ids.length === 0) return 0;
  if ((await activeMemberCount(db, ids)) !== ids.length) {
    throw new Error("recordLetter: unknown or inactive member");
  }

  const history = await db
    .select({ id: mpPositions.id, mpId: mpPositions.mpId, position: mpPositions.position })
    .from(mpPositions)
    .where(inArray(mpPositions.mpId, ids));
  const latest = new Map<string, { id: number; position: string }>();
  for (const row of history) {
    if (row.id > (latest.get(row.mpId)?.id ?? 0)) latest.set(row.mpId, row);
  }
  const silent = ids.filter((id) => (latest.get(id)?.position ?? "no_reply") === "no_reply");
  if (silent.length === 0) return 0;

  await db.insert(mpPositions).values(
    silent.map((mpId) => ({
      mpId,
      position: "no_reply" as const,
      letterSentAt: sentAt,
      recordedBy,
    })),
  );
  return silent.length;
}
