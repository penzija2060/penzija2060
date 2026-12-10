import type { Mp, MpPosition } from "@/db/schema";
import { compareText } from "@/lib/compareText";

import type { MpRow } from "../types";

// What `toMpRows` needs of a position row: no note, no reviewer.
export type PositionRow = Pick<MpPosition, "id" | "mpId" | "position" | "date" | "sourceUrl"> & {
  letterSentAt: Date | null;
};

/**
 * Each member with where they stand now. The table is append-only, so the latest position is the
 * row with the highest id (not the newest date: an entry made later wins, as in `mpTally`); a
 * member with no row is "no reply" with no date and no source. `letterSentAt` is the newest letter
 * date over ALL of the member's rows, because a later answer must not hide that a letter went out.
 * Ordered by party, then name, in Macedonian (`compareText`, done here and not in SQL, where the
 * database's collation decides). Plain JSON: dates are strings, and an absent value is an absent
 * key.
 */
export function toMpRows(
  members: Pick<Mp, "id" | "name" | "party" | "constituency" | "email">[],
  positions: PositionRow[],
): MpRow[] {
  const latest = new Map<string, PositionRow>();
  const letters = new Map<string, Date>();
  for (const row of positions) {
    const current = latest.get(row.mpId);
    if (!current || row.id > current.id) latest.set(row.mpId, row);
    const sent = letters.get(row.mpId);
    if (row.letterSentAt && (!sent || row.letterSentAt > sent))
      letters.set(row.mpId, row.letterSentAt);
  }

  return members
    .map((member): MpRow => {
      const position = latest.get(member.id);
      const letterSentAt = letters.get(member.id);
      return {
        id: member.id,
        name: member.name,
        party: member.party,
        constituency: member.constituency ?? "",
        email: member.email,
        position: position?.position ?? "no_reply",
        ...(position?.date ? { date: position.date } : {}),
        ...(position?.sourceUrl ? { sourceUrl: position.sourceUrl } : {}),
        ...(letterSentAt ? { letterSentAt: letterSentAt.toISOString() } : {}),
      };
    })
    .sort((a, b) => compareText(a.party, b.party) || compareText(a.name, b.name));
}
