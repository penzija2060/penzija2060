import type { AnyDb } from "@/db/atomic.server";
import { purgeStalePending } from "@/features/allies/repository.server";
import { deleteExpiredSessions } from "@/features/review/session.server";
import { purgeExpiredPending } from "@/features/supporters/repository.server";

import { errorLabel } from "./http.server";
import { deleteExpiredLimits } from "./rateLimit.server";

// What the privacy page promises, kept by a mechanism rather than a hope: pending pledges are
// deleted 7 days after their last confirmation email, pending endorsements nobody decided after 30
// days, rate-limit rows when their window ends (up to a day), review sessions after 30 days. There
// is no scheduler on the site and nothing here calls out, so the work rides on requests that
// happen anyway: `runRetention` (through `tryRetention`) is called by the review route and page once
// somebody has signed in, never by a visitor who has proved nothing, and `touchRetention` by the
// home page and `GET /api/health`, so an uptime probe keeps it running. The every-50th-call
// cleanups in `createPledge` and `checkRateLimit` stay: they only make it sooner.

export type RetentionResult = {
  pledges: number;
  endorsements: number;
  limits: number;
  sessions: number;
};

/** Deletes everything past its retention, and says how many rows of each kind. Throws on failure. */
export async function runRetention(db: AnyDb, now: Date): Promise<RetentionResult> {
  const [pledges, endorsements, limits, sessions] = await Promise.all([
    purgeExpiredPending(db, now),
    purgeStalePending(db, now),
    deleteExpiredLimits(db, now),
    deleteExpiredSessions(db, now),
  ]);
  return { pledges, endorsements, limits, sessions };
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
