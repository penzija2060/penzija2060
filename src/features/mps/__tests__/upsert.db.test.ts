import { eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { mpPositions, mps } from "@/db/schema";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import {
  MAX_DEACTIVATIONS,
  UpsertRefusedError,
  mpsWithLatestPosition,
  setPosition,
  upsertMps,
} from "../repository.server";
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
  email: `M.${n}@sobranie.mk`,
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

  it("writes the address on insert and takes the file's address on update", async () => {
    await upsertMps(db, [mp(1)]);
    expect(must((await stored())[0]).email).toBe("M.1@sobranie.mk");

    await upsertMps(db, [mp(1, { email: "New.Address@sobranie.mk" })]);
    expect(must((await stored())[0]).email).toBe("New.Address@sobranie.mk");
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
        {
          id: "m1",
          name: "Исправено име",
          party: "Партија Б",
          constituency: "ИЕ 5",
          email: "M.1@sobranie.mk",
          active: true,
        },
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

describe("upsertMps and a file that would take too many members off the list", () => {
  const all = Array.from({ length: 120 }, (_, i) => mp(i + 1));
  const activeCount = async () => (await stored()).filter((row) => row.active).length;

  beforeEach(async () => {
    await upsertMps(db, all);
  });

  it("refuses a truncated file (one row against 120), names the count, and changes nothing", async () => {
    const result = upsertMps(db, [mp(1, { name: "Нов назив" })]);

    await expect(result).rejects.toBeInstanceOf(UpsertRefusedError);
    await expect(result).rejects.toThrow(/119/);
    expect(await activeCount()).toBe(120);
    // Not even the row that was in the file was written.
    expect(must((await stored()).find((row) => row.id === "m1")).name).toBe("Име 1");
  });

  it(`refuses ${MAX_DEACTIVATIONS + 1} members taken off the list, and allows ${MAX_DEACTIVATIONS}`, async () => {
    await expect(upsertMps(db, all.slice(MAX_DEACTIVATIONS + 1))).rejects.toThrow(/11 members/);
    expect(await activeCount()).toBe(120);

    expect(await upsertMps(db, all.slice(MAX_DEACTIVATIONS))).toEqual({
      upserted: 110,
      deactivated: 10,
    });
    expect(await activeCount()).toBe(110);
  });

  it("goes ahead with force, and says how many it took off", async () => {
    expect(await upsertMps(db, [mp(1)], { force: true })).toEqual({
      upserted: 1,
      deactivated: 119,
    });
    expect(await activeCount()).toBe(1);
  });

  it("counts only members who were active: ones already off the list do not add up", async () => {
    await upsertMps(db, all.slice(MAX_DEACTIVATIONS));
    // Ten are inactive now; dropping ten more is within the limit.
    expect(await upsertMps(db, all.slice(2 * MAX_DEACTIVATIONS))).toEqual({
      upserted: 100,
      deactivated: 10,
    });
  });
});
