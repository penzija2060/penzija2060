import { and, count, eq, max } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { mpPositions, mps } from "@/db/schema";

import { ASSEMBLY_SEATS } from "./data/assembly";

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
