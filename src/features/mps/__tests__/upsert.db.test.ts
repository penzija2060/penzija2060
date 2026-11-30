import { eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { mpPositions, mps } from "@/db/schema";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { mpsWithLatestPosition, setPosition, upsertMps } from "../repository.server";
import type { MpInput } from "../types";

let db: AnyDb;
let close: () => Promise<void>;

beforeEach(async () => {
  ({ db, close } = await testDb());
});
afterEach(async () => {
  await close();
});

const mp = (n: number, overrides: Partial<MpInput> = {}): MpInput => ({
  id: `m${n}`,
  name: `Име ${n}`,
  party: "Партија А",
  constituency: "ИЕ 1",
  ...overrides,
});
const stored = () => db.select().from(mps);

describe("upsertMps", () => {
  it("inserts every row and counts them", async () => {
    expect(await upsertMps(db, [mp(1), mp(2), mp(3, { constituency: null })])).toEqual({
      upserted: 3,
      deactivated: 0,
    });

    const rows = await stored();
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.active)).toBe(true);
    expect(must(rows.find((row) => row.id === "m3")).constituency).toBeNull();
  });

  it("updates name, party and constituency of a member already there, and brings them back", async () => {
    await upsertMps(db, [mp(1), mp(2)]);
    await db.update(mps).set({ active: false }).where(eq(mps.id, "m1"));

    const result = await upsertMps(db, [
      mp(1, { name: "Исправено име", party: "Партија Б", constituency: "ИЕ 5" }),
      mp(2),
    ]);

    expect(result).toEqual({ upserted: 2, deactivated: 0 });
    expect(await stored()).toEqual(
      expect.arrayContaining([
        { id: "m1", name: "Исправено име", party: "Партија Б", constituency: "ИЕ 5", active: true },
      ]),
    );
  });

  it("takes a member who is not in the file out of the list, and keeps their history", async () => {
    await upsertMps(db, [mp(1), mp(2), mp(3)]);
    await setPosition(db, {
      mpId: "m3",
      position: "for",
      date: "2026-12-01",
      sourceUrl: "https://example.test/x",
      recordedBy: "Рецензент",
    });

    const result = await upsertMps(db, [mp(1), mp(2)]);

    expect(result).toEqual({ upserted: 2, deactivated: 1 });
    expect(must((await stored()).find((row) => row.id === "m3")).active).toBe(false);
    expect((await mpsWithLatestPosition(db)).map((row) => row.id).sort()).toEqual(["m1", "m2"]);
    expect(await db.select().from(mpPositions)).toHaveLength(1);
  });

  it("does not count a member who was already inactive as deactivated again", async () => {
    await upsertMps(db, [mp(1), mp(2)]);
    await upsertMps(db, [mp(1)]);

    expect(await upsertMps(db, [mp(1)])).toEqual({ upserted: 1, deactivated: 0 });
  });

  it("is idempotent: the same file twice changes nothing", async () => {
    await upsertMps(db, [mp(1), mp(2)]);
    const before = await stored();

    expect(await upsertMps(db, [mp(1), mp(2)])).toEqual({ upserted: 2, deactivated: 0 });
    expect(await stored()).toEqual(before);
  });

  it("refuses an empty list, which would take everyone off the page", async () => {
    await upsertMps(db, [mp(1)]);

    await expect(upsertMps(db, [])).rejects.toThrow(/no rows/);
    expect(must((await stored())[0]).active).toBe(true);
  });

  it("refuses a repeated id", async () => {
    await expect(upsertMps(db, [mp(1), mp(1, { name: "Друго" })])).rejects.toThrow(/m1/);
    expect(await stored()).toHaveLength(0);
  });
});
