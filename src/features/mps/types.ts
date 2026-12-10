import type { MpPosition } from "@/db/schema";
import type { Language } from "@/i18n/languages";

export type Position = MpPosition["position"];

// The four answers, in the order the page shows them. Never merged: "against" and "partly" are not
// one number, and "no reply" is an answer of its own.
export const POSITIONS: readonly Position[] = ["for", "against", "partial", "no_reply"];

// One member of the Assembly with where they stand now: the LATEST row of `mp_positions` (the
// table is append-only, so the highest id), or "no_reply" with no date and no source when there is
// none. Plain JSON, which is all a loader may return, so every date is a string: `date` is
// "yyyy-mm-dd", `letterSentAt` an ISO timestamp (the newest letter date over all of the member's
// rows, whichever row is the latest).
export type MpRow = {
  id: string;
  name: string;
  // The parliamentary group, as the Assembly's site lists it (`data/mps.sources.md`).
  party: string;
  constituency: string;
  // The member's official address at the Assembly (`data/mps.sources.md`). Null only while the
  // migration has not been followed by the import.
  email: string | null;
  position: Position;
  date?: string;
  sourceUrl?: string;
  letterSentAt?: string;
};

export type MpsData = {
  language: Language;
  rows: MpRow[];
  // The `partija` query value when it names a party present in `rows`, else null: the screen
  // filters from this one value, so the server and the client render the same.
  party: string | null;
  isSample: boolean;
};

// A row of `data/mps.csv`: the five columns, nothing else about a person.
export type MpInput = {
  id: string;
  name: string;
  party: string;
  constituency: string | null;
  email: string;
};

export type PositionInput = {
  mpId: string;
  position: Position;
  // "yyyy-mm-dd"; required for every position except "no_reply".
  date: string | null;
  // Required for every position except "no_reply": an http(s) address.
  sourceUrl?: string;
  note?: string;
  // The review account that recorded it.
  recordedBy: string;
};
