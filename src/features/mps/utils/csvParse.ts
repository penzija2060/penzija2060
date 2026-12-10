import { BOM } from "@/lib/csv";

import type { MpInput } from "../types";

const HEADER = ["id", "name", "party", "constituency", "email"];

// The Assembly's published shape (`scripts/mps-fetch.ts` checks the same). Nothing looser: another
// address is a conversation with the maintainer, not a wider pattern.
const EMAIL = /^[A-Za-z0-9.-]+@sobranie\.mk$/;

// RFC 4180: quoted cells may hold commas, line breaks and doubled quotes. Returns the cells of each
// non-blank line with the number of the line it started on.
function cells(text: string): { line: number; cells: string[] }[] {
  const rows: { line: number; cells: string[] }[] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let startLine = 1;

  const endCell = () => {
    row.push(cell);
    cell = "";
  };
  const endRow = () => {
    endCell();
    // A blank line is one empty cell.
    if (row.length > 1 || row[0]?.trim() !== "") rows.push({ line: startLine, cells: row });
    row = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const char = text.charAt(i);
    if (quoted) {
      if (char === '"' && text.charAt(i + 1) === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else {
        cell += char;
        if (char === "\n") line += 1;
      }
    } else if (char === '"') quoted = true;
    else if (char === ",") endCell();
    else if (char === "\r" && text.charAt(i + 1) === "\n") continue;
    else if (char === "\n" || char === "\r") {
      endRow();
      line += 1;
      startLine = line;
    } else cell += char;
  }
  if (cell !== "" || row.length > 0) endRow();
  return rows;
}

/**
 * The rows of `data/mps.csv`: the columns `id,name,party,constituency,email`, a byte-order mark and
 * CRLF tolerated, every field trimmed except `email` (machine-written, never trimmed: a space is an
 * error), blank lines skipped, no comment lines (where the list came from
 * is in `data/mps.sources.md`). An empty constituency is null: the source did not give it. Throws,
 * naming the line, on another header, a row with the wrong number of cells, a row with no id, name
 * or party, an `email` that is not an address at sobranie.mk, and a repeated id (an upsert could not tell which of two rows wins).
 */
export function parseMpsCsv(text: string): MpInput[] {
  const [head, ...body] = cells(text.startsWith(BOM) ? text.slice(BOM.length) : text);
  const header = head?.cells.map((name) => name.trim());
  if (!header || header.join(",") !== HEADER.join(",")) {
    throw new Error(
      `mps csv: the header must be ${HEADER.join(",")}, found "${header?.join(",") ?? ""}"`,
    );
  }

  const seen = new Set<string>();
  return body.map(({ line, cells: row }) => {
    if (row.length !== HEADER.length) {
      throw new Error(`mps csv: line ${line} has ${row.length} cells, expected ${HEADER.length}`);
    }
    const [id = "", name = "", party = "", constituency = ""] = row.map((value) => value.trim());
    const email = row[4] ?? "";
    for (const [field, value] of [
      ["id", id],
      ["name", name],
      ["party", party],
    ] as const) {
      if (value === "") throw new Error(`mps csv: line ${line} has no ${field}`);
    }
    if (seen.has(id)) throw new Error(`mps csv: line ${line} repeats the id ${id}`);
    if (!EMAIL.test(email)) {
      throw new Error(
        `mps csv: line ${line}: email must be an address at sobranie.mk, found "${email}"`,
      );
    }
    seen.add(id);
    return { id, name, party, constituency: constituency === "" ? null : constituency, email };
  });
}
