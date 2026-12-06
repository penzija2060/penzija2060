import { lt, sql } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { rateLimits } from "@/db/schema";

import { normaliseEmail } from "./emailAddress";
import { hmac } from "./hash";

export type RateLimit = { allowed: boolean; retryAfterSeconds: number };

/**
 * Fixed-window rate limiting in one atomic upsert, so simultaneous calls cannot all read the same
 * count. A window that has ended starts again at 1. `key` is an HMAC, never an address.
 */
export async function checkRateLimit(
  db: AnyDb,
  key: string,
  limit: number,
  windowSeconds: number,
  now: Date,
): Promise<RateLimit> {
  const resetAt = new Date(now.getTime() + windowSeconds * 1000);
  // Cast explicitly: the same SQL runs on neon-http and PGlite, which type bare parameters alike.
  const current = sql`${now.toISOString()}::timestamptz`;
  const next = sql`${resetAt.toISOString()}::timestamptz`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${rateLimits.resetAt} <= ${current} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        resetAt: sql`CASE WHEN ${rateLimits.resetAt} <= ${current} THEN ${next} ELSE ${rateLimits.resetAt} END`,
      },
    })
    .returning({ count: rateLimits.count, resetAt: rateLimits.resetAt });
  if (!row) throw new Error("checkRateLimit: the upsert returned no row");
  // Rows whose window ended are deleted by `runRetention` (hourly, from the home page and the
  // health probe), not here: on EAS Hosting every query is a subrequest of the Worker, and a
  // request is allowed ten. A row left over for a while carries only an HMAC and a count.

  if (row.count <= limit) return { allowed: true, retryAfterSeconds: 0 };
  const wait = Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000);
  return { allowed: false, retryAfterSeconds: Math.max(1, wait) };
}

/**
 * Deletes the rows whose window has ended, so a row lives at most its own window (the privacy page
 * says up to a day, and the longest window is a day). Returns how many it deleted. (`runRetention`
 * does the same in its one statement; this is the statement on its own.)
 */
export async function deleteExpiredLimits(db: AnyDb, now: Date): Promise<number> {
  const deleted = await db
    .delete(rateLimits)
    .where(lt(rateLimits.resetAt, now))
    .returning({ key: rateLimits.key });
  return deleted.length;
}

/**
 * The client's key for a day: an HMAC of the day and `x-real-ip`, which the host's own proxy sets
 * from the connection and overwrites if a client sends it (Vercel does, and so did EAS Hosting);
 * `x-forwarded-for` and the like can be forged and are never read. With no header every client
 * shares the key "unknown", and the limit still applies.
 */
export function clientKey(request: Request, salt: string, day: string): Promise<string> {
  const ip = request.headers.get("x-real-ip")?.trim() || "unknown";
  return hmac(salt, `${day}:${ip}`);
}

// An address's key. Salted, so it cannot be matched against a plain SHA-256 of an address.
export const rateLimitEmailKey = (salt: string, email: string): Promise<string> =>
  hmac(salt, normaliseEmail(email));
