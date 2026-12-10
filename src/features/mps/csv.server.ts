import { sampleData } from "@/features/sample/sample.server";
import { mk } from "@/i18n/mk";
import { csvResponse, toCsv } from "@/lib/csv";
import { requireDb, serverEnv } from "@/lib/env.server";

import { mpsWithLatestPosition } from "./repository.server";
import type { MpRow, Position } from "./types";
import { MPS_CSV_FILENAME } from "./utils/csvFile";
import { toMpRows } from "./utils/rows";

// The second column is the parliamentary group (the `party` column of the table and of
// `?partija=`): the file says what the cells are.
const HEADER = ["name", "group", "constituency", "email", "position", "date", "source"];

// The position as the Macedonian page words it, whichever language the visitor read the page in:
// the file is one file.
const LABEL: Record<Position, string> = {
  for: mk.mps.position.for,
  against: mk.mps.position.against,
  partial: mk.mps.position.partial,
  no_reply: mk.mps.position.noReply,
};

/**
 * GET /api/csv/pratenici[?partija=<group>]: the MPs table as a spreadsheet. One row per active
 * member, ordered as the page is: name, group, constituency, email, position (the Macedonian label), the
 * date of that position and its source address (both empty for "no reply"). `partija` keeps only
 * the members of exactly that group, so a name that is not there gives a file with a header and no
 * rows, never everybody. A byte-order mark so Excel reads Cyrillic, and every cell neutralised
 * against formulas: names and sources are text from outside. Fails closed in production without a
 * database (a 503); sample mode serves the made-up members.
 */
export async function handleMpsCsv(request: Request): Promise<Response> {
  const party = new URL(request.url).searchParams.get("partija");
  const rows: MpRow[] = serverEnv().sampleMode
    ? toMpRows(
        sampleData.mps.filter((mp) => mp.active),
        sampleData.mpPositions,
      )
    : await mpsWithLatestPosition(requireDb());

  const chosen = party ? rows.filter((row) => row.party === party) : rows;
  const body = toCsv(
    HEADER,
    chosen.map((row) => [
      row.name,
      row.party,
      row.constituency,
      row.email ?? "",
      LABEL[row.position],
      row.date ?? "",
      row.sourceUrl ?? "",
    ]),
    { neutralizeFormulas: true },
  );
  return csvResponse(MPS_CSV_FILENAME, body);
}
