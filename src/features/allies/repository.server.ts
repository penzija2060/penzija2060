import { and, asc, count, eq, lt, sql } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { endorsements, type Endorsement } from "@/db/schema";
import { normaliseEmail } from "@/lib/emailAddress";
import { RuleError } from "@/lib/rules";

import { AGREEMENT_CONSENT_VERSION } from "./data/agreement";
import {
  isRejectReason,
  type DecideInput,
  type EndorsementInput,
  type EndorsementKind,
  type PublicEndorsement,
} from "./types";
import { toPublicEndorsement } from "./utils/public";
import { slugify } from "./utils/slug";

// Errors thrown here never contain a name, an address or anything else a submitter wrote: they end
// up in logs.

/**
 * The public count of endorsements of `kind`: approved ones only, never pending or rejected. An
 * endorsement is approved only with the submitter's consent to publish and a recorded way it was
 * verified.
 */
export async function approvedCount(db: AnyDb, kind: EndorsementKind): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(endorsements)
    .where(and(eq(endorsements.kind, kind), eq(endorsements.status, "approved")));
  return row?.total ?? 0;
}

// For a name with no letter or digit a slug could keep.
const FALLBACK_SLUG = "potpis";
// A lost race for a slug is two submissions of one name in the same instant; three in a row is not
// a thing that happens, and on EAS Hosting every statement is a subrequest of a budget of ten.
const MAX_SLUG_ATTEMPTS = 3;

/**
 * Stores a pending endorsement and returns its id and slug. The slug is `slugify(name)`, then
 * `-2`, `-3` … when taken, found and written in ONE statement: the insert selects the first
 * candidate no row of any status has (the unique index counts them all), from `base` and as many
 * numbered ones as there are rows that start with it. Two simultaneous submissions of one name
 * cannot both get the same slug: the insert goes through the unique index (`ON CONFLICT DO
 * NOTHING`, which reports a taken slug as "no row" on every driver, where a unique-violation error
 * is shaped differently on neon-http and PGlite), and a lost race tries again, up to 3 times.
 * (Plain SQL, as `recordLetter`: the query builder has no insert that selects its own slug.)
 *
 * Throws without the current consent version: nothing is stored that the submitter did not agree
 * to have published.
 */
export async function createEndorsement(
  db: AnyDb,
  input: EndorsementInput,
): Promise<{ id: number; slug: string }> {
  if (input.publishConsentVersion !== AGREEMENT_CONSENT_VERSION) {
    throw new Error("createEndorsement: the publish consent version is missing or out of date");
  }
  const base = slugify(input.name) || FALLBACK_SLUG;
  const text = (value: string | null) => sql`${value}::text`;

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const result = await db.execute(sql`
      insert into endorsements
        (kind, name, slug, title, website, quote, contact_email, publish_consent_version)
      select
        ${input.kind}::endorsement_kind, ${text(input.name)}, free.slug, ${text(input.title || null)},
        ${text(input.website || null)}, ${text(input.quote || null)},
        ${text(normaliseEmail(input.contactEmail))}, ${text(input.publishConsentVersion)}
      from (
        select candidate.slug
        from (
          select ${text(base)} as slug, 1 as n
          union all
          select ${text(base)} || '-' || n, n
          from generate_series(
            2,
            (select count(*) + 2 from endorsements
              where slug = ${text(base)} or slug like ${text(base)} || '-%')
          ) as n
        ) as candidate
        where not exists (select 1 from endorsements e where e.slug = candidate.slug)
        order by candidate.n
        limit 1
      ) as free
      on conflict (slug) do nothing
      returning id, slug
    `);
    const [row] = (result as { rows: { id: number; slug: string }[] }).rows;
    if (row) return { id: row.id, slug: row.slug };
  }
  throw new Error(`createEndorsement: no free slug in ${MAX_SLUG_ATTEMPTS} attempts`);
}

/** The approved endorsements of `kind` as the public sees them, the first to sign first. */
export async function approvedEndorsements(
  db: AnyDb,
  kind: EndorsementKind,
): Promise<PublicEndorsement[]> {
  const rows = await db
    .select({
      slug: endorsements.slug,
      name: endorsements.name,
      title: endorsements.title,
      website: endorsements.website,
      quote: endorsements.quote,
      signedAt: endorsements.signedAt,
    })
    .from(endorsements)
    .where(and(eq(endorsements.kind, kind), eq(endorsements.status, "approved")))
    .orderBy(asc(endorsements.signedAt), asc(endorsements.id));
  return rows.map(toPublicEndorsement);
}

/** For the review page: every pending row in full, the oldest first. */
export function pendingEndorsements(db: AnyDb): Promise<Endorsement[]> {
  return db
    .select()
    .from(endorsements)
    .where(eq(endorsements.status, "pending"))
    .orderBy(asc(endorsements.createdAt), asc(endorsements.id));
}

// What a rejection removes from the row (the privacy page promises it).
const REJECTED_CLEARED = {
  contactEmail: null,
  title: null,
  website: null,
  quote: null,
  logoKey: null,
} as const;

// A name that is, or says it is, a political party is never on the page, whether it signs as an
// organisation or as a person (the agreement excludes parties): a reviewer can only reject it, with
// the reason "party".
const PARTY_NAME = /партија|party|сојуз на партии/i;

/**
 * Approves or rejects a pending endorsement, and records who decided and when. Approving needs the
 * way it was verified; rejecting needs a reason from `REJECT_REASONS`; a name that looks like a
 * political party (either kind) can only be rejected with the reason "party". Rejecting also
 * removes the contact address, the title, the website, the quote and the logo (the privacy page
 * says so): the name, kind, reason, reviewer, consent version and dates stay, as the record of what
 * was decided. Throws for an unknown id and for a row that is already decided (a decision is
 * final, also when two reviewers press at once).
 *
 * A rule a reviewer broke is a `RuleError` with a stable code (`verified_how_required`,
 * `reason_required`, `decision_invalid`, `not_found`, `already_decided`, `party_rejected_only`,
 * `party_reason`); an empty reviewer name is a plain `Error`, a bug of the caller.
 */
export async function decideEndorsement(db: AnyDb, input: DecideInput): Promise<void> {
  const { id, decision, reason } = input;
  const reviewer = input.reviewer.trim();
  const verifiedHow = input.verifiedHow?.trim() ?? "";

  if (reviewer === "") throw new Error("decideEndorsement: the reviewer is required");
  if (decision === "approved") {
    if (verifiedHow === "") {
      throw new RuleError(
        "verified_how_required",
        "decideEndorsement: approving needs the way it was verified",
      );
    }
  } else if (decision === "rejected") {
    if (!isRejectReason(reason)) {
      throw new RuleError(
        "reason_required",
        "decideEndorsement: rejecting needs a reason from the list",
      );
    }
  } else {
    throw new RuleError(
      "decision_invalid",
      "decideEndorsement: the decision is approved or rejected",
    );
  }

  const [row] = await db
    .select({ name: endorsements.name, status: endorsements.status })
    .from(endorsements)
    .where(eq(endorsements.id, id));
  if (!row) throw new RuleError("not_found", "decideEndorsement: endorsement not found");
  if (row.status !== "pending") {
    throw new RuleError("already_decided", "decideEndorsement: already decided");
  }

  if (PARTY_NAME.test(row.name)) {
    if (decision === "approved") {
      throw new RuleError(
        "party_rejected_only",
        "decideEndorsement: a political party is never approved (reject it as party)",
      );
    }
    if (reason !== "party") {
      throw new RuleError(
        "party_reason",
        "decideEndorsement: a political party is rejected with the reason party",
      );
    }
  }

  // Only a row that is still pending: the other of two simultaneous decisions finds none.
  const [decided] = await db
    .update(endorsements)
    .set({
      status: decision,
      reason: decision === "rejected" ? (reason ?? null) : null,
      verifiedHow: decision === "approved" ? verifiedHow : null,
      verifiedBy: reviewer,
      decidedAt: sql`now()`,
      ...(decision === "rejected" ? REJECTED_CLEARED : {}),
    })
    .where(and(eq(endorsements.id, id), eq(endorsements.status, "pending")))
    .returning({ id: endorsements.id });
  if (!decided) throw new RuleError("already_decided", "decideEndorsement: already decided");
}

const PENDING_KEPT_DAYS = 30;

/** A pending endorsement created before this moment has gone undecided for 30 days. */
export const stalePendingCutoff = (now: Date): Date =>
  new Date(now.getTime() - PENDING_KEPT_DAYS * 24 * 60 * 60 * 1000);

/**
 * Deletes pending endorsements nobody decided in 30 days: the retention the privacy page states.
 * A decided row is never deleted here. Returns how many rows it deleted. (`runRetention` does the
 * same in its one statement; this is the statement on its own.)
 */
export async function purgeStalePending(db: AnyDb, now: Date): Promise<number> {
  const cutoff = stalePendingCutoff(now);
  const deleted = await db
    .delete(endorsements)
    .where(and(eq(endorsements.status, "pending"), lt(endorsements.createdAt, cutoff)))
    .returning({ id: endorsements.id });
  return deleted.length;
}
