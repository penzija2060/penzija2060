import type { Endorsement } from "@/db/schema";
import type { Language } from "@/i18n/languages";

export type EndorsementKind = Endorsement["kind"];

// What the sign form posts and `createEndorsement` stores. `language` is the language the
// submitter filled the form in; the table has no column for it, so it is checked and not kept (the
// reviewer writes to the contact address in whichever language the name suggests).
export type EndorsementInput = {
  kind: EndorsementKind;
  name: string;
  // An organisation's sector, a person's role.
  title?: string;
  website?: string;
  quote?: string;
  // For the review page only; never published.
  contactEmail: string;
  // The version of the consent sentence the submitter ticked (`AGREEMENT_CONSENT_VERSION`).
  publishConsentVersion: string;
  language: Language;
};

// What a visitor may see of an approved endorsement, and nothing else: never the contact address,
// the rejection reason, the reviewer, or how it was verified.
export type PublicEndorsement = {
  slug: string;
  name: string;
  title?: string;
  website?: string;
  quote?: string;
  // ISO timestamp, so the data is plain JSON.
  signedAt: string;
};

// Plain JSON, which is all a loader may return.
export type AlliesData = {
  language: Language;
  organisations: PublicEndorsement[];
  experts: PublicEndorsement[];
  isSample: boolean;
};

export const REJECT_REASONS = ["party", "unverified", "duplicate", "other"] as const;
export type RejectReason = (typeof REJECT_REASONS)[number];

export const isRejectReason = (value: unknown): value is RejectReason =>
  typeof value === "string" && (REJECT_REASONS as readonly string[]).includes(value);

export type Decision = "approved" | "rejected";

export type DecideInput = {
  id: number;
  decision: Decision;
  // Who decided: the review page's account name.
  reviewer: string;
  // Required to reject, and one of `REJECT_REASONS`; checked at run time because the review page
  // passes what a reviewer chose.
  reason?: string;
  // Required to approve: how the endorsement was checked ("official email 2026-12-03", "public
  // statement <url>").
  verifiedHow?: string;
};

// The translation keys `POST /api/endorse` answers a bad submission with (`error`), so the form can
// show a message without the server ever echoing what was sent. `error` is the generic one.
export const ENDORSE_ERRORS = [
  "allies.form.nameInvalid",
  "allies.form.titleInvalid",
  "allies.form.websiteInvalid",
  "allies.form.quoteInvalid",
  "allies.form.emailInvalid",
  "allies.form.consentInvalid",
  "allies.form.rateLimited",
  "allies.form.unavailable",
  "allies.form.error",
] as const;
export type EndorseError = (typeof ENDORSE_ERRORS)[number];

export const isEndorseError = (value: unknown): value is EndorseError =>
  typeof value === "string" && (ENDORSE_ERRORS as readonly string[]).includes(value);
