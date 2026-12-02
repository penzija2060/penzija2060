import { and, count, eq, gt, lt, max, sql } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { supporters } from "@/db/schema";
import { emailHmac, normaliseEmail } from "@/lib/emailAddress";
import type { ServerEnv } from "@/lib/env.server";
import { sha256 } from "@/lib/hash";
import { randomToken } from "@/lib/token.server";
import { defaultLanguage, isLanguage, type Language } from "@/i18n/languages";

import type { PledgeOutcome } from "./utils/state";

// The version of the consent text a visitor agreed to ("join.consentNote"); change it when that
// text changes. It is stored on the row.
export const PLEDGE_CONSENT_VERSION = "2026-11-28";

const CONFIRM_VALID_MS = 7 * 24 * 60 * 60 * 1000;

const toLanguage = (value: string): Language => (isLanguage(value) ? value : defaultLanguage);

export type PledgeInput = { email: string; language: Language; source: string };
export type PledgeResult = { outcome: PledgeOutcome; confirmToken?: string };

/**
 * Stores a pending pledge, or settles a repeat one. A pending address gets a NEW confirm token and
 * a fresh 7 days (the old link stops working; its language and consent version are updated, its
 * source page is kept); a confirmed address changes nothing and sends
 * nothing; a deleted one no longer carries its address, so it is a new pledge. The unique
 * `email_hmac` makes simultaneous pledges for one address resolve to one row.
 */
export async function createPledge(
  db: AnyDb,
  env: Pick<ServerEnv, "emailHmacKey">,
  { email, language, source }: PledgeInput,
  now: Date,
): Promise<PledgeResult> {
  if (!env.emailHmacKey) throw new Error("createPledge: EMAIL_HMAC_KEY is not set");
  const address = normaliseEmail(email);
  const addressHmac = await emailHmac(env.emailHmacKey, address);
  const confirmToken = randomToken();
  const confirmTokenHash = await sha256(confirmToken);
  const confirmExpiresAt = new Date(now.getTime() + CONFIRM_VALID_MS);

  // Expired pending rows are deleted by `runRetention` (the home page and the health probe run it
  // hourly), not here: on EAS Hosting every query is a subrequest of the Worker, and a request is
  // allowed ten, so a pledge spends none of its own on housekeeping. The confirm check refuses an
  // expired token on its own.
  return settlePledge(db, {
    address,
    addressHmac,
    confirmToken,
    confirmTokenHash,
    confirmExpiresAt,
    language,
    source,
  });
}

type Settle = {
  address: string;
  addressHmac: string;
  confirmToken: string;
  confirmTokenHash: string;
  confirmExpiresAt: Date;
  language: Language;
  source: string;
};

// ONE upsert settles a new and a pending address: insert, or on the taken `email_hmac` replace the
// token of the row if it is still pending (`setWhere`); `xmax = 0` tells an inserted row from an
// updated one. A confirmed row is left alone and returns nothing, and one more read says so. The
// loop only repeats if that row disappears between the two statements (deleted), and once.
async function settlePledge(db: AnyDb, pledge: Settle): Promise<PledgeResult> {
  // What a resend replaces: the token and its 7 days, the language of the email now being sent and
  // the consent text just agreed to. The `source` stays the page where the person first joined.
  const resendFields = {
    confirmTokenHash: pledge.confirmTokenHash,
    confirmExpiresAt: pledge.confirmExpiresAt,
    language: pledge.language,
    consentVersion: PLEDGE_CONSENT_VERSION,
  };
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const [settled] = await db
      .insert(supporters)
      .values({
        ...resendFields,
        source: pledge.source,
        email: pledge.address,
        emailHmac: pledge.addressHmac,
      })
      .onConflictDoUpdate({
        target: supporters.emailHmac,
        set: resendFields,
        setWhere: eq(supporters.status, "pending"),
      })
      .returning({ inserted: sql<boolean>`(xmax = 0)` });
    if (settled) {
      return {
        outcome: settled.inserted ? "created" : "resent",
        confirmToken: pledge.confirmToken,
      };
    }

    const [existing] = await db
      .select({ status: supporters.status })
      .from(supporters)
      .where(eq(supporters.emailHmac, pledge.addressHmac));
    if (existing?.status === "confirmed") return { outcome: "already_confirmed" };
  }
  throw new Error("createPledge: the pledge could not be settled");
}

export type ConfirmResult =
  | {
      ok: true;
      number: number;
      manageToken: string;
      alreadyConfirmed: boolean;
      // The language the pledge was made in, which is also the language of the email link.
      language: Language;
    }
  | { ok: false; reason: "invalid" | "expired" };

/**
 * Confirms a pending pledge: ONE statement sets the status, takes the next number from the
 * sequence and stores the hash of a new manage token, so two confirmations can never share a
 * number. Pressing the same link again on a confirmed pledge issues a FRESH manage token (the old
 * one stops working) and returns the same number: the emailed link stays the way back to "see my
 * number" and "delete my pledge". A deleted pledge never gets one.
 */
export async function confirmPledge(
  db: AnyDb,
  confirmToken: string,
  now: Date,
): Promise<ConfirmResult> {
  const confirmTokenHash = await sha256(confirmToken);
  const manageToken = randomToken();
  const manageTokenHash = await sha256(manageToken);

  const [confirmed] = await db
    .update(supporters)
    .set({
      status: "confirmed",
      number: sql`nextval('supporter_number_seq')`,
      manageTokenHash,
      confirmedAt: now,
    })
    .where(
      and(
        eq(supporters.confirmTokenHash, confirmTokenHash),
        eq(supporters.status, "pending"),
        gt(supporters.confirmExpiresAt, now),
      ),
    )
    .returning({ number: supporters.number, language: supporters.language });
  if (confirmed?.number != null) {
    return {
      ok: true,
      number: confirmed.number,
      manageToken,
      alreadyConfirmed: false,
      language: toLanguage(confirmed.language),
    };
  }

  const [row] = await db
    .select({
      id: supporters.id,
      status: supporters.status,
      confirmExpiresAt: supporters.confirmExpiresAt,
    })
    .from(supporters)
    .where(eq(supporters.confirmTokenHash, confirmTokenHash));
  if (!row) return { ok: false, reason: "invalid" };

  if (row.status === "confirmed") {
    const [renewed] = await db
      .update(supporters)
      .set({ manageTokenHash })
      .where(and(eq(supporters.id, row.id), eq(supporters.status, "confirmed")))
      .returning({ number: supporters.number, language: supporters.language });
    if (renewed?.number == null) return { ok: false, reason: "invalid" };
    return {
      ok: true,
      number: renewed.number,
      manageToken,
      alreadyConfirmed: true,
      language: toLanguage(renewed.language),
    };
  }
  if (row.status === "pending" && row.confirmExpiresAt <= now) {
    return { ok: false, reason: "expired" };
  }
  return { ok: false, reason: "invalid" };
}

/** A confirmed supporter by the manage token from the welcome link, or null. */
export async function supporterByManageToken(
  db: AnyDb,
  manageToken: string,
): Promise<{ number: number; language: Language } | null> {
  const [row] = await db
    .select({ number: supporters.number, language: supporters.language })
    .from(supporters)
    .where(
      and(
        eq(supporters.manageTokenHash, await sha256(manageToken)),
        eq(supporters.status, "confirmed"),
      ),
    );
  if (!row || row.number === null) return null;
  return { number: row.number, language: toLanguage(row.language) };
}

/**
 * Deletes a pledge by its manage token: the email, its HMAC and the token hash are cleared, the
 * status becomes "deleted", and the number stays, retired. Returns the address (for the deletion
 * email, held in memory only) or null when the token matches nothing.
 */
export async function deleteByManageToken(
  db: AnyDb,
  manageToken: string,
  now: Date = new Date(),
): Promise<{ email: string | null; language: Language } | null> {
  const manageTokenHash = await sha256(manageToken);
  const matches = and(
    eq(supporters.manageTokenHash, manageTokenHash),
    eq(supporters.status, "confirmed"),
  );
  const [row] = await db
    .select({ email: supporters.email, language: supporters.language })
    .from(supporters)
    .where(matches);
  if (!row) return null;
  // Only the statement that actually changes the row reports a deletion, so two presses cannot
  // both send the deletion email.
  const deleted = await db
    .update(supporters)
    .set({
      email: null,
      emailHmac: null,
      manageTokenHash: null,
      status: "deleted",
      deletedAt: now,
    })
    .where(matches)
    .returning({ id: supporters.id });
  if (deleted.length === 0) return null;
  return { email: row.email, language: toLanguage(row.language) };
}

/** The public count: confirmed supporters only, never pending or deleted ones. */
export async function confirmedCount(db: AnyDb): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(supporters)
    .where(eq(supporters.status, "confirmed"));
  return row?.total ?? 0;
}

/** The last number ever assigned, retired ones included; 0 when none. */
export async function lastAssignedNumber(db: AnyDb): Promise<number> {
  const [row] = await db.select({ last: max(supporters.number) }).from(supporters);
  return row?.last ?? 0;
}

/**
 * Every pledge by status, for the review page: confirmed (the public count), pending (not yet
 * confirmed, never public) and deleted (retired numbers). One grouped query.
 */
export async function supporterCounts(
  db: AnyDb,
): Promise<{ confirmed: number; pending: number; deleted: number }> {
  const rows = await db
    .select({ status: supporters.status, total: count() })
    .from(supporters)
    .groupBy(supporters.status);
  const of = (status: (typeof rows)[number]["status"]) =>
    rows.find((row) => row.status === status)?.total ?? 0;
  return { confirmed: of("confirmed"), pending: of("pending"), deleted: of("deleted") };
}

/**
 * Deletes pending pledges whose confirmation window ended: the 7 days the privacy page states.
 * Returns how many it deleted. (`runRetention` does the same in its one statement; this is the
 * statement on its own.)
 */
export async function purgeExpiredPending(db: AnyDb, now: Date): Promise<number> {
  const deleted = await db
    .delete(supporters)
    .where(and(eq(supporters.status, "pending"), lt(supporters.confirmExpiresAt, now)))
    .returning({ id: supporters.id });
  return deleted.length;
}
