import { compareText } from "@/lib/compareText";

import type { MpRow } from "../types";

/**
 * The parties (parliamentary groups) present in `rows`, once each, alphabetical in Macedonian
 * (`compareText`, which knows ѓ, ќ, љ and њ and is the same on the server and in the browser).
 * Alphabetical, never by size: a party is never ranked.
 */
export const parties = (rows: Pick<MpRow, "party">[]): string[] =>
  [...new Set(rows.map((row) => row.party))].sort(compareText);

/** The requested party if `rows` has it, else null (an unknown or empty value filters nothing). */
export const partyIn = (rows: Pick<MpRow, "party">[], requested: string | null | undefined) =>
  requested && rows.some((row) => row.party === requested) ? requested : null;
