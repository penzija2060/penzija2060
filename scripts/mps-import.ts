// Writes the members of the Assembly (`data/mps.csv`) to the database:
//   pnpm mps:import          (reads DATABASE_URL from the environment or from .env.local)
// Another file: `pnpm tsx --env-file-if-exists=.env.local scripts/mps-import.ts other.csv`.
// Safe to run again: a member is inserted by its id, one already there gets the file's name, party
// and constituency, and one that is not in the file is set inactive (their positions stay). Prints
// "120 rows", and "N deactivated" when it took anyone off the list. Where the list comes from is in
// data/mps.sources.md.
import { readFileSync } from "node:fs";

import { createDb } from "@/db/client.server";
import { upsertMps } from "@/features/mps/repository.server";
import { parseMpsCsv } from "@/features/mps/utils/csvParse";

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error("mps-import: usage: pnpm mps:import <file.csv> (the script passes data/mps.csv)");
    process.exitCode = 1;
    return;
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("mps-import: DATABASE_URL is not set (export it, or put it in .env.local)");
    process.exitCode = 1;
    return;
  }
  const rows = parseMpsCsv(readFileSync(file, "utf8"));
  if (rows.length === 0) {
    // Nothing is written: a file with no members would take every member off the page.
    console.error(`mps-import: ${file} has no rows (only a header); nothing was changed`);
    process.exitCode = 1;
    return;
  }
  const { upserted, deactivated } = await upsertMps(createDb(url), rows);
  console.log(`${upserted} rows`);
  if (deactivated > 0) console.log(`${deactivated} deactivated`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
