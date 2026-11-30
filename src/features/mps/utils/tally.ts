import type { MpRow } from "../types";

export type Tally = {
  for: number;
  against: number;
  partial: number;
  noReply: number;
  total: number;
};

/**
 * How the members stand: four categories, never merged, and the total they add up to. Every member
 * is in exactly one (a member with no position row is "no reply"), so the four always sum to
 * `total`. The home page's count (`mpTally` in the repository) counts "for" the same way.
 */
export function tally(rows: MpRow[]): Tally {
  const counts: Tally = { for: 0, against: 0, partial: 0, noReply: 0, total: rows.length };
  for (const { position } of rows) {
    if (position === "no_reply") counts.noReply += 1;
    else counts[position] += 1;
  }
  return counts;
}

/** How many have gone on record: the latest position is anything but "no reply". */
export const onRecord = (counts: Tally): number => counts.for + counts.against + counts.partial;

/**
 * The date of the most recent letter, as an ISO timestamp, or undefined while none has been sent.
 * ISO timestamps in one format compare as text.
 */
export function lastLetter(rows: MpRow[]): string | undefined {
  return rows.reduce<string | undefined>(
    (latest, { letterSentAt }) =>
      letterSentAt !== undefined && (latest === undefined || letterSentAt > latest)
        ? letterSentAt
        : latest,
    undefined,
  );
}
