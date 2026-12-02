import { sql } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { stalePendingCutoff } from "@/features/allies/repository.server";

import { errorLabel } from "./http.server";

// What the privacy page promises, kept by a mechanism rather than a hope: pending pledges are
// deleted 7 days after their last confirmation email, pending endorsements nobody decided after 30
// days, rate-limit rows when their window ends (up to a day), review sessions after 30 days. There
// is no scheduler on the site and nothing here calls out, so the work rides on requests that
// happen anyway: `runRetention` (through `tryRetention`) is called by the review route and page once
// somebody has signed in, never by a visitor who has proved nothing, and `touchRetention` by the
// home page and `GET /api/health`, so an uptime probe keeps it running.
//
// The four deletes are ONE statement, because on EAS Hosting every query is a subrequest of the
// Worker and a request is allowed ten (see `src/lib/__tests__/subrequests.db.test.ts`): a page that
// ran them as four would spend half its budget on housekeeping.

export type RetentionResult = {
  pledges: number;
  endorsements: number;
  limits: number;
  sessions: number;
};

// A bigint count arrives as a string from neon-http and as a number or bigint from PGlite.
const asCount = (value: unknown) => Number(value ?? 0);

/**
 * Deletes everything past its retention, in one statement, and says how many rows of each kind.
 * Throws on failure. (Plain SQL: the query builder has no statement with several deletes; the
 * result is read as `recordLetter` reads one, through `rows`.)
 */
export async function runRetention(db: AnyDb, now: Date): Promise<RetentionResult> {
  const at = sql`${now.toISOString()}::timestamptz`;
  const cutoff = sql`${stalePendingCutoff(now).toISOString()}::timestamptz`;
  const result = await db.execute(sql`
    with
      pledges as (
        delete from supporters where status = 'pending' and confirm_expires_at < ${at} returning id
      ),
      endorsements as (
        delete from endorsements where status = 'pending' and created_at < ${cutoff} returning id
      ),
      limits as (delete from rate_limits where reset_at < ${at} returning key),
      sessions as (delete from review_sessions where expires_at < ${at} returning id)
    select
      (select count(*) from pledges) as pledges,
      (select count(*) from endorsements) as endorsements,
      (select count(*) from limits) as limits,
      (select count(*) from sessions) as sessions
  `);
  const [row] = (result as { rows: Record<string, unknown>[] }).rows;
  if (!row) throw new Error("runRetention: the statement returned no row");
  return {
    pledges: asCount(row.pledges),
    endorsements: asCount(row.endorsements),
    limits: asCount(row.limits),
    sessions: asCount(row.sessions),
  };
}

/**
 * `runRetention` that never fails the request that asked for it: housekeeping must not take a page
 * down. A failure is logged as its name and SQLSTATE (see `errorLabel`) and answers null.
 */
export async function tryRetention(
  db: AnyDb,
  now: Date = new Date(),
): Promise<RetentionResult | null> {
  try {
    return await runRetention(db, now);
  } catch (error) {
    console.error("retention failed:", errorLabel(error));
    return null;
  }
}

const GUARD_MS = 60 * 60 * 1000;

/**
 * A `tryRetention` that runs at most once an hour per instance (null while it is not due), for the
 * routes everybody calls: the home page and the health probe would otherwise scan the tables on
 * every request. The hour is counted from the attempt, so a database that is down is not asked again
 * for each request. An isolate that is recycled starts a new hour, which is only more cleaning.
 */
export function retentionGuard() {
  let lastAttempt: number | null = null;
  return async (db: AnyDb, now: Date = new Date()): Promise<RetentionResult | null> => {
    if (lastAttempt !== null && now.getTime() - lastAttempt < GUARD_MS) return null;
    lastAttempt = now.getTime();
    return tryRetention(db, now);
  };
}

/** The guard the site's routes share. */
export const touchRetention = retentionGuard();
