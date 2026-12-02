import { and, count, eq, max, sql, type SQLWrapper } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { endorsements, mpPositions, mps, supporters } from "@/db/schema";
import { ASSEMBLY_SEATS } from "@/features/mps/data/assembly";

// The site's live numbers: supporters by status and the last number ever assigned, approved
// endorsements by kind, and the members on record in favour. The home page, the roadmap and the
// review page each read a subset of these, and read them all in ONE statement: on EAS Hosting
// every query is a subrequest of the Worker, and a request is allowed ten (see
// `src/lib/__tests__/subrequests.db.test.ts`). Each number here is also a function of its own
// repository (`confirmedCount`, `mpTally`, ...); those define it, this agrees with them (a test
// says so).
export type SiteCounts = {
  // Pledges by status: confirmed is the public count, pending is never public, deleted are the
  // retired numbers.
  confirmed: number;
  pending: number;
  deleted: number;
  // The last number ever assigned, retired ones included; 0 when none.
  lastNumber: number;
  // Approved endorsements by kind.
  organisations: number;
  experts: number;
  // Members whose latest position is "for", among the active members; and the active members, or
  // the 120 seats while the table is empty (as `mpTally`).
  mpsFor: number;
  mpsTotal: number;
};

// A query as a scalar subquery, read as a number (a count arrives as a string from neon-http).
const scalar = (query: SQLWrapper) => sql<number>`(${query})`.mapWith(Number);

const approved = (db: AnyDb, kind: "organisation" | "person") =>
  db
    .select({ n: count() })
    .from(endorsements)
    .where(and(eq(endorsements.kind, kind), eq(endorsements.status, "approved")));

const pledges = (db: AnyDb, status: "confirmed" | "pending" | "deleted") =>
  db.select({ n: count() }).from(supporters).where(eq(supporters.status, status));

export async function siteCounts(db: AnyDb): Promise<SiteCounts> {
  // The latest position of each member is the row with the highest id (the table is append-only).
  const latest = db
    .select({ latestId: max(mpPositions.id).as("latest_id") })
    .from(mpPositions)
    .groupBy(mpPositions.mpId)
    .as("latest");
  const [row] = await db
    .select({
      confirmed: scalar(pledges(db, "confirmed")),
      pending: scalar(pledges(db, "pending")),
      deleted: scalar(pledges(db, "deleted")),
      lastNumber: scalar(
        db.select({ n: sql`coalesce(${max(supporters.number)}, 0)` }).from(supporters),
      ),
      organisations: scalar(approved(db, "organisation")),
      experts: scalar(approved(db, "person")),
      mpsFor: scalar(
        db
          .select({ n: count() })
          .from(latest)
          .innerJoin(mpPositions, eq(mpPositions.id, latest.latestId))
          .innerJoin(mps, eq(mps.id, mpPositions.mpId))
          .where(and(eq(mps.active, true), eq(mpPositions.position, "for"))),
      ),
      activeMps: scalar(db.select({ n: count() }).from(mps).where(eq(mps.active, true))),
    })
    .from(sql`(select 1) as one`);
  if (!row) throw new Error("siteCounts: the statement returned no row");
  const { activeMps, ...counts } = row;
  return { ...counts, mpsTotal: activeMps > 0 ? activeMps : ASSEMBLY_SEATS };
}
