import { en } from "@/i18n/en";
import type { Language } from "@/i18n/languages";
import { mk } from "@/i18n/mk";

export type PledgeOutcome = "created" | "resent" | "already_confirmed";

const trees = { mk, en };

// What the join form says after a pledge. The same words for every outcome, so the form never
// reveals whether an address already pledged or already confirmed.
export const pledgeOutcomeMessage = (_outcome: PledgeOutcome, language: Language): string =>
  trees[language].join.checkEmailText;

export type ConfirmFailure = "invalid" | "expired";

// What `/api/potvrdi` answers, read defensively: anything unexpected is "invalid" (nothing was
// confirmed that the page could know about). The redirect must stay on this site, so only a path
// that starts with a single slash is followed.
export type ConfirmResponse = { redirect: string } | { failure: ConfirmFailure };

export function parseConfirmResponse(body: unknown): ConfirmResponse {
  if (body === null || typeof body !== "object") return { failure: "invalid" };
  const { ok, redirect, reason } = body as Record<string, unknown>;
  if (ok === true && typeof redirect === "string" && /^\/(?![/\\])/.test(redirect)) {
    return { redirect };
  }
  return { failure: reason === "expired" ? "expired" : "invalid" };
}
