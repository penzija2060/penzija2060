import { and, eq, gt, isNull, lt, lte, or, sql } from "drizzle-orm";

import { runAtomic, type AnyDb } from "@/db/atomic.server";
import { reviewAccounts, reviewSessions } from "@/db/schema";
import { normaliseEmail } from "@/lib/emailAddress";
import { sha256 } from "@/lib/hash";

import { ITERATIONS, verifyPassword } from "./utils/password";

// Accounts are made by the CLI (`pnpm reviewers add`); a session is a random token in an HttpOnly
// cookie, and the table holds only its SHA-256, so a copy of the database cannot be used to sign
// in. There is no cookie secret to keep.

const COOKIE = "p2060_review";
const SESSION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
// After this many wrong passwords in a row the account waits LOCK_MINUTES before it can try again.
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
// Checked against when the address is unknown, or the account cannot be tried (disabled, locked),
// so the time a refusal takes does not tell which of them it was. It takes the iteration count of
// the real hashes, so it costs what they cost whenever that count changes.
const DUMMY_HASH = `pbkdf2$${ITERATIONS}$${"0".repeat(32)}$${"0".repeat(64)}`;

// 32 random bytes as base64url: 43 characters that need no escaping in a cookie.
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function sessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export type Reviewer = { id: number; name: string };

// What the cookie functions read of a request: loaders get an `ImmutableRequest`, the route a
// `Request`.
type RequestLike = { url: string; headers: Pick<Headers, "get"> };

function cookieToken(request: Pick<RequestLike, "headers">): string | null {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === COOKIE) return value.join("=");
  }
  return null;
}

// Secure everywhere but on a local http server: on EAS Hosting the worker may see an internal URL.
const secure = (request: Pick<RequestLike, "url">) => {
  const { protocol, hostname } = new URL(request.url);
  return protocol === "https:" || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(hostname);
};

const attributes = (request: Pick<RequestLike, "url">, maxAge: number) =>
  `HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure(request) ? "; Secure" : ""}`;

/** The `Set-Cookie` value that signs a browser in: 30 days, Secure on https. */
export const sessionCookie = (request: Pick<RequestLike, "url">, token: string) =>
  `${COOKIE}=${token}; ${attributes(request, SESSION_DAYS * 86400)}`;

/** The `Set-Cookie` value that removes the cookie. */
export const clearedCookie = (request: Pick<RequestLike, "url">) =>
  `${COOKIE}=; ${attributes(request, 0)}`;

/**
 * The reviewer a request's cookie belongs to, or null: no cookie, a token of the wrong shape or one
 * never issued, a session that has expired, an account that has been disabled.
 */
export async function reviewerFromRequest(
  db: AnyDb,
  request: Pick<RequestLike, "headers"> | undefined,
  now: Date = new Date(),
): Promise<Reviewer | null> {
  const token = request ? cookieToken(request) : null;
  if (!token || !TOKEN_PATTERN.test(token)) return null;
  const [row] = await db
    .select({ id: reviewAccounts.id, name: reviewAccounts.name })
    .from(reviewSessions)
    .innerJoin(reviewAccounts, eq(reviewSessions.accountId, reviewAccounts.id))
    .where(
      and(
        eq(reviewSessions.tokenHash, await sha256(token)),
        gt(reviewSessions.expiresAt, now),
        isNull(reviewAccounts.disabledAt),
      ),
    );
  return row ?? null;
}

// "invalid": wrong password, unknown address, disabled account. "locked": too many wrong passwords.
// The route answers both the same way; the difference is for the tests and for nobody else.
export type LoginResult = { ok: true; token: string } | { ok: false; reason: "invalid" | "locked" };

/**
 * Checks the password and opens a session. Each attempt is COUNTED BEFORE it is checked, in one
 * UPDATE that also locks the account at the fifth: simultaneous guesses queue on that row, so a
 * burst of them gets five tries in all, where counting after the check would let every one of the
 * burst through. The right password clears the count (and a lock the fifth attempt itself set).
 */
export async function login(
  db: AnyDb,
  email: string,
  password: string,
  now: Date = new Date(),
): Promise<LoginResult> {
  const [account] = await db
    .select()
    .from(reviewAccounts)
    .where(eq(sql`lower(${reviewAccounts.email})`, normaliseEmail(email)));
  if (!account || account.disabledAt) {
    await verifyPassword(password, DUMMY_HASH);
    return { ok: false, reason: "invalid" };
  }
  if (account.lockedUntil && account.lockedUntil > now) {
    await verifyPassword(password, DUMMY_HASH);
    return { ok: false, reason: "locked" };
  }

  const stamp = (date: Date) => sql`${date.toISOString()}::timestamptz`;
  const lapsed = sql`(${reviewAccounts.lockedUntil} is not null and ${reviewAccounts.lockedUntil} <= ${stamp(now)})`;
  const attempts = sql`(case when ${lapsed} then 1 else ${reviewAccounts.failedAttempts} + 1 end)`;
  const lockEnds = new Date(now.getTime() + LOCK_MINUTES * MINUTE_MS);
  const [counted] = await db
    .update(reviewAccounts)
    .set({
      failedAttempts: attempts,
      lockedUntil: sql`case when ${attempts} >= ${MAX_FAILED} then ${stamp(lockEnds)} when ${lapsed} then null else ${reviewAccounts.lockedUntil} end`,
    })
    .where(
      and(
        eq(reviewAccounts.id, account.id),
        isNull(reviewAccounts.disabledAt),
        or(isNull(reviewAccounts.lockedUntil), lte(reviewAccounts.lockedUntil, now)),
      ),
    )
    .returning({ id: reviewAccounts.id });
  // Locked by the attempts that were counted while this one was waiting for the row.
  if (!counted) {
    await verifyPassword(password, DUMMY_HASH);
    return { ok: false, reason: "locked" };
  }

  if (!(await verifyPassword(password, account.passwordHash))) {
    return { ok: false, reason: "invalid" };
  }

  const token = sessionToken();
  await runAtomic(db, [
    db
      .update(reviewAccounts)
      .set({ failedAttempts: 0, lockedUntil: null })
      .where(eq(reviewAccounts.id, account.id)),
    db.insert(reviewSessions).values({
      accountId: account.id,
      tokenHash: await sha256(token),
      expiresAt: new Date(now.getTime() + SESSION_DAYS * DAY_MS),
    }),
  ]);
  return { ok: true, token };
}

/** Ends the session of the request's cookie, if it has one. */
export async function logout(db: AnyDb, request: Pick<RequestLike, "headers">): Promise<void> {
  const token = cookieToken(request);
  if (!token || !TOKEN_PATTERN.test(token)) return;
  await db.delete(reviewSessions).where(eq(reviewSessions.tokenHash, await sha256(token)));
}

/** Deletes the sessions past their 30 days (the privacy page says so). Returns how many. */
export async function deleteExpiredSessions(db: AnyDb, now: Date): Promise<number> {
  const deleted = await db
    .delete(reviewSessions)
    .where(lt(reviewSessions.expiresAt, now))
    .returning({ id: reviewSessions.id });
  return deleted.length;
}
