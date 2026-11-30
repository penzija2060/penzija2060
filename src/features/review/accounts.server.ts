import { asc, eq, sql } from "drizzle-orm";

import { runAtomic, type AnyDb } from "@/db/atomic.server";
import { reviewAccounts, reviewSessions } from "@/db/schema";
import { isValidEmail, normaliseEmail } from "@/lib/emailAddress";

import { generatePassword, hashPassword } from "./utils/password";

// The review accounts, as the CLI (`pnpm reviewers`, scripts/reviewers.ts) manages them. There is
// no sign-up and no account page: the maintainer makes an account, reads out the one-time password
// it prints, and that is the only time the password exists in the clear. Errors here are plain
// `Error`s whose messages the CLI prints, and they hold no password.

const byEmail = (email: string) => eq(sql`lower(${reviewAccounts.email})`, normaliseEmail(email));

/** Makes an account. `password` is shown once by the caller and stored only as a hash. */
export async function addReviewer(
  db: AnyDb,
  email: string,
  name: string,
): Promise<{ email: string; name: string; password: string }> {
  const address = normaliseEmail(email);
  const shown = name.trim().replace(/\s+/g, " ");
  if (!isValidEmail(address)) throw new Error(`"${email}" is not an email address`);
  if (shown === "") throw new Error("the account needs a name: it is shown on what it records");

  const password = generatePassword();
  const [created] = await db
    .insert(reviewAccounts)
    .values({ email: address, name: shown, passwordHash: await hashPassword(password) })
    .onConflictDoNothing({ target: reviewAccounts.email })
    .returning({ id: reviewAccounts.id });
  if (!created) throw new Error(`a reviewer with the email ${address} already exists`);
  return { email: address, name: shown, password };
}

/**
 * A new one-time password for an account, which also unlocks it, enables it if it was disabled
 * and signs out every session it had. `wasDisabled` says the last of those happened.
 */
export async function resetReviewer(
  db: AnyDb,
  email: string,
): Promise<{ email: string; name: string; password: string; wasDisabled: boolean }> {
  const [account] = await db.select().from(reviewAccounts).where(byEmail(email));
  if (!account) throw new Error(`no reviewer with the email ${normaliseEmail(email)}`);

  const password = generatePassword();
  await runAtomic(db, [
    db
      .update(reviewAccounts)
      .set({
        passwordHash: await hashPassword(password),
        failedAttempts: 0,
        lockedUntil: null,
        disabledAt: null,
      })
      .where(eq(reviewAccounts.id, account.id)),
    db.delete(reviewSessions).where(eq(reviewSessions.accountId, account.id)),
  ]);
  return {
    email: account.email,
    name: account.name,
    password,
    wasDisabled: account.disabledAt !== null,
  };
}

/** Stops an account signing in, and signs out its sessions. What it recorded stays recorded. */
export async function disableReviewer(db: AnyDb, email: string): Promise<{ name: string }> {
  const [account] = await db.select().from(reviewAccounts).where(byEmail(email));
  if (!account) throw new Error(`no reviewer with the email ${normaliseEmail(email)}`);

  await runAtomic(db, [
    db
      .update(reviewAccounts)
      .set({ disabledAt: new Date() })
      .where(eq(reviewAccounts.id, account.id)),
    db.delete(reviewSessions).where(eq(reviewSessions.accountId, account.id)),
  ]);
  return { name: account.name };
}

export type ReviewerListing = {
  email: string;
  name: string;
  state: "active" | "locked" | "disabled";
  // Only while it is locked.
  lockedUntil?: Date;
};

/** Every account by email, with its state at `now`: never a hash, a token or a count. */
export async function listReviewers(db: AnyDb, now: Date): Promise<ReviewerListing[]> {
  const rows = await db.select().from(reviewAccounts).orderBy(asc(reviewAccounts.email));
  return rows.map((row): ReviewerListing => {
    const base = { email: row.email, name: row.name };
    if (row.disabledAt) return { ...base, state: "disabled" };
    if (row.lockedUntil && row.lockedUntil > now) {
      return { ...base, state: "locked", lockedUntil: row.lockedUntil };
    }
    return { ...base, state: "active" };
  });
}
