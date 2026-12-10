import { readFileSync } from "node:fs";
import path from "node:path";

import { asc } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { mps } from "@/db/schema";
import { testDb } from "@/test/pglite";

import { ASSEMBLY_SEATS } from "../data/assembly";
import { mpsWithLatestPosition, upsertMps } from "../repository.server";
import { parseMpsCsv } from "../utils/csvParse";
import { tally } from "../utils/tally";

let db: AnyDb;
let close: () => Promise<void>;

beforeEach(async () => {
  ({ db, close } = await testDb());
});
afterEach(async () => {
  await close();
});

const read = (file: string) => readFileSync(path.join(process.cwd(), "data", file), "utf8");

// The groups `data/mps.sources.md` lists, with their counts: the rows of its table, which start with
// `| <label> | <name on sobranie.mk> | <count> |`.
function documentedGroups(): Map<string, number> {
  const groups = new Map<string, number>();
  for (const line of read("mps.sources.md").split("\n")) {
    const [, label, , count] = line.split("|").map((cell) => cell.trim());
    if (line.startsWith("|") && label && /^\d+$/.test(count ?? ""))
      groups.set(label, Number(count));
  }
  return groups;
}

describe("data/mps.csv", () => {
  it("is 120 members, each with an id, a name, a party and one of the six electoral units", () => {
    const rows = parseMpsCsv(read("mps.csv"));

    expect(rows).toHaveLength(ASSEMBLY_SEATS);
    expect(new Set(rows.map((row) => row.id)).size).toBe(ASSEMBLY_SEATS);
    expect(new Set(rows.map((row) => row.name)).size).toBe(ASSEMBLY_SEATS);
    for (const row of rows) {
      expect(row.constituency).toMatch(/^ИЕ [1-6]$/);
      // The ids are the Assembly's own (a UUID), never a number made up here.
      expect(row.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    }
  });

  it("uses only the parliamentary groups that mps.sources.md lists, with the counts it gives", () => {
    const documented = documentedGroups();
    const counts = new Map<string, number>();
    for (const { party } of parseMpsCsv(read("mps.csv"))) {
      counts.set(party, (counts.get(party) ?? 0) + 1);
    }

    expect(documented.size).toBeGreaterThanOrEqual(2);
    expect(Object.fromEntries(counts)).toEqual(Object.fromEntries(documented));
  });

  it("has no cell a spreadsheet would run as a formula, and nothing but the five columns", () => {
    const text = read("mps.csv");

    expect(text.split("\n")[0]).toBe("id,name,party,constituency,email");
    for (const row of parseMpsCsv(text)) {
      expect(`${row.name}${row.party}`).not.toMatch(/^[=+\-@]/);
    }
  });

  it("carries an official address at sobranie.mk for every member, into the table", async () => {
    await upsertMps(db, parseMpsCsv(read("mps.csv")));
    const rows = await db.select().from(mps);

    expect(rows).toHaveLength(120);
    for (const row of rows) expect(row.email).toMatch(/^[A-Za-z0-9.-]+@sobranie\.mk$/);
  });

  it("imports into an empty table as 120 rows, and again as the same 120", async () => {
    const rows = parseMpsCsv(read("mps.csv"));

    expect(await upsertMps(db, rows)).toEqual({ upserted: 120, deactivated: 0 });
    expect(await upsertMps(db, rows)).toEqual({ upserted: 120, deactivated: 0 });
    expect(await db.select().from(mps).orderBy(asc(mps.id))).toHaveLength(120);
  });

  it("is 120 members who have not answered, before any position is recorded", async () => {
    await upsertMps(db, parseMpsCsv(read("mps.csv")));

    expect(tally(await mpsWithLatestPosition(db))).toEqual({
      for: 0,
      against: 0,
      partial: 0,
      noReply: 120,
      total: 120,
    });
  });
});
