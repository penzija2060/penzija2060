import type { MpRow } from "../types";

/**
 * The parties (parliamentary groups) present in `rows`, once each, alphabetical in Macedonian
 * (`localeCompare("mk")`, which knows ѓ, ќ, љ and њ; Chrome has no `Intl` number data for `mk`, but
 * string collation is what the sort is for). Alphabetical, never by size: a party is never ranked.
 */
export const parties = (rows: Pick<MpRow, "party">[]): string[] =>
  [...new Set(rows.map((row) => row.party))].sort((a, b) => a.localeCompare(b, "mk"));

/** The requested party if `rows` has it, else null (an unknown or empty value filters nothing). */
export const partyIn = (rows: Pick<MpRow, "party">[], requested: string | null | undefined) =>
  requested && rows.some((row) => row.party === requested) ? requested : null;
