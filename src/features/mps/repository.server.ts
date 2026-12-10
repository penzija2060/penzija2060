import { and, count, eq, inArray, max, notInArray, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

import { runAtomic, type AnyDb } from "@/db/atomic.server";
import { type Mp, mpPositions, mps } from "@/db/schema";
import { isDay } from "@/lib/day";
import { RuleError } from "@/lib/rules";
import { isWebAddress } from "@/lib/webAddress";

import { ASSEMBLY_SEATS } from "./data/assembly";
import type { MpInput, MpRow, PositionInput } from "./types";
import { type PositionRow, toMpRows } from "./utils/rows";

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

// A seat changes hands now and then; ten at once is not a file that is right. More than this many
// members taken off the list by one import is refused unless it is forced.
export const MAX_DEACTIVATIONS = 10;

/** `upsertMps` refused the file; nothing was written. The message says why, in one line. */
export class UpsertRefusedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UpsertRefusedError";
  }
}

/**
 * Writes the members of `data/mps.csv`: a new one is inserted, one already there (by `id`) gets
 * the file's name, party and constituency and is active again, and a member who is in the table
 * but not in the file is set inactive (a seat changed hands; their positions stay, the page and the
 * counts leave them out). One transaction. Returns how many rows the file had and how many members
 * it took off the list.
 *
 * Refused, with nothing written (an `UpsertRefusedError`): an empty list, a repeated id, and a file
 * that would take more than `MAX_DEACTIVATIONS` active members off the list (a truncated file
 * would otherwise empty the page, and the count would only be printed afterwards) unless `force`.
 */
export async function upsertMps(
  db: AnyDb,
  rows: MpInput[],
  { force = false }: { force?: boolean } = {},
): Promise<{ upserted: number; deactivated: number }> {
  if (rows.length === 0) {
    throw new UpsertRefusedError("no rows (a file with no members would deactivate all of them)");
  }
  const ids = rows.map((row) => row.id);
  const repeated = ids.find((id, index) => ids.indexOf(id) !== index);
  if (repeated !== undefined) {
    throw new UpsertRefusedError(`the id ${repeated} is in the list twice`);
  }

  // Counted before anything is written.
  const dropped = await db
    .select({ id: mps.id })
    .from(mps)
    .where(and(eq(mps.active, true), notInArray(mps.id, ids)));
  if (dropped.length > MAX_DEACTIVATIONS && !force) {
    throw new UpsertRefusedError(
      `the file has ${rows.length} rows and would take ${dropped.length} members off the list (more than ${MAX_DEACTIVATIONS}); nothing was changed. If the file is the whole list, run it again with --force`,
    );
  }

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
          email: proposed(mps.email),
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
  // One query, a member and each of their positions (or one row with none): on EAS Hosting every
  // query is a subrequest of the Worker, and a request is allowed ten. Not the note and not the
  // reviewer: neither is a visitor's business.
  const rows = await db
    .select({
      id: mps.id,
      name: mps.name,
      party: mps.party,
      constituency: mps.constituency,
      email: mps.email,
      positionId: mpPositions.id,
      position: mpPositions.position,
      date: mpPositions.date,
      sourceUrl: mpPositions.sourceUrl,
      letterSentAt: mpPositions.letterSentAt,
    })
    .from(mps)
    .leftJoin(mpPositions, eq(mpPositions.mpId, mps.id))
    .where(eq(mps.active, true));

  const members = new Map<string, Pick<Mp, "id" | "name" | "party" | "constituency" | "email">>();
  const positions: PositionRow[] = [];
  for (const row of rows) {
    if (!members.has(row.id)) {
      members.set(row.id, {
        id: row.id,
        name: row.name,
        party: row.party,
        constituency: row.constituency,
        email: row.email,
      });
    }
    if (row.positionId !== null && row.position !== null) {
      positions.push({
        id: row.positionId,
        mpId: row.id,
        position: row.position,
        date: row.date,
        sourceUrl: row.sourceUrl,
        letterSentAt: row.letterSentAt,
      });
    }
  }
  return toMpRows([...members.values()], positions);
}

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
 * without one is not published. A rule a reviewer broke is a `RuleError` with a stable code:
 * `source_required`, `date_required`, `date_invalid` (a "no reply" with a date that is not a day),
 * `member_unknown` (an unknown or inactive member).
 */
export async function setPosition(db: AnyDb, input: PositionInput): Promise<void> {
  const { mpId, position, date, sourceUrl, note, recordedBy } = input;
  if (position !== "no_reply") {
    if (!sourceUrl || !isWebAddress(sourceUrl) || !URL.canParse(sourceUrl)) {
      throw new RuleError(
        "source_required",
        "setPosition: a source address (http or https) is required",
      );
    }
    if (!isDay(date)) {
      throw new RuleError("date_required", "setPosition: a date (yyyy-mm-dd) is required");
    }
  } else if (date !== null && !isDay(date)) {
    throw new RuleError("date_invalid", "setPosition: the date must be yyyy-mm-dd");
  }
  if ((await activeMemberCount(db, [mpId])) !== 1) {
    throw new RuleError("member_unknown", "setPosition: unknown or inactive member");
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
 * appended. Throws, and appends nothing, for an unknown or inactive member (`member_unknown`) and
 * for a date that is not a day (`date_invalid`), both `RuleError`s.
 */
export async function recordLetter(
  db: AnyDb,
  mpIds: string[],
  date: Date | string,
  recordedBy: string,
): Promise<number> {
  const sentAt = typeof date === "string" ? new Date(`${date}T00:00:00.000Z`) : date;
  if ((typeof date === "string" && !isDay(date)) || Number.isNaN(sentAt.getTime())) {
    throw new RuleError("date_invalid", "recordLetter: the date is not a day");
  }
  const ids = [...new Set(mpIds)];
  if (ids.length === 0) return 0;
  if ((await activeMemberCount(db, ids)) !== ids.length) {
    throw new RuleError("member_unknown", "recordLetter: unknown or inactive member");
  }

  // One statement, so an answer recorded a moment ago cannot be overwritten by a read that is out
  // of date: a member gets a row only if, at the moment of the insert, their latest row is "no
  // reply" or they have none. (Plain SQL: the insert-select of the query builder names every column
  // of the table, `id` included.)
  const inserted = await db.execute(sql`
    insert into mp_positions (mp_id, position, letter_sent_at, recorded_by)
    select m.id, 'no_reply'::mp_position_kind, ${sentAt.toISOString()}::timestamptz, ${recordedBy}::text
    from mps m
    where m.id in (${sql.join(
      ids.map((id) => sql`${id}`),
      sql`, `,
    )})
      and m.active
      and not exists (
        select 1 from mp_positions p
        where p.mp_id = m.id
          and p.position <> 'no_reply'
          and p.id = (select max(l.id) from mp_positions l where l.mp_id = m.id)
      )
    returning id
  `);
  return (inserted as { rows: unknown[] }).rows.length;
}
