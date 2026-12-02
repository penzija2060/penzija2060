import type { AnyDb } from "@/db/atomic.server";
import { approvedCount } from "@/features/allies/repository.server";
import { mpTally, setPosition } from "@/features/mps/repository.server";
import { lastAssignedNumber, supporterCounts } from "@/features/supporters/repository.server";
import { seedEndorsement, seedMp, seedSupporter } from "@/test/fixtures";
import { testDb } from "@/test/pglite";

import { siteCounts } from "../siteCounts.server";

let db: AnyDb;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await testDb());
});
afterAll(async () => {
  await close();
});

// Everything the one statement reads, as the repositories that own each number read it.
async function separately(database: AnyDb) {
  const [pledges, lastNumber, organisations, experts, tally] = await Promise.all([
    supporterCounts(database),
    lastAssignedNumber(database),
    approvedCount(database, "organisation"),
    approvedCount(database, "person"),
    mpTally(database),
  ]);
  return {
    ...pledges,
    lastNumber,
    organisations,
    experts,
    mpsFor: tally.for,
    mpsTotal: tally.total,
  };
}

describe("siteCounts", () => {
  it("is zeros, the 120 seats and no number while the tables are empty, in one statement", async () => {
    const select = jest.spyOn(db, "select");
    expect(await siteCounts(db)).toEqual({
      confirmed: 0,
      pending: 0,
      deleted: 0,
      lastNumber: 0,
      organisations: 0,
      experts: 0,
      mpsFor: 0,
      mpsTotal: 120,
    });
    // The outer select and its seven scalar subqueries are built here, but sent as one statement:
    // the statement count is what `subrequests.db.test.ts` proves.
    expect(select).toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it("agrees with the repositories' own counts", async () => {
    await seedSupporter(db, { status: "confirmed", number: 5 });
    await seedSupporter(db, { status: "confirmed", number: 7 });
    await seedSupporter(db);
    await seedSupporter(db, { status: "deleted", number: 9, email: null, emailHmac: null });
    await seedEndorsement(db, { status: "approved" });
    await seedEndorsement(db, { status: "approved" });
    await seedEndorsement(db, { kind: "person", status: "approved" });
    await seedEndorsement(db, { kind: "person" });
    await seedEndorsement(db, { status: "rejected", reason: "duplicate", verifiedBy: "Уредник" });
    const [a, b, c] = [await seedMp(db), await seedMp(db), await seedMp(db)];
    await seedMp(db, { active: false });
    const record = (mpId: string, position: "for" | "against" | "no_reply") =>
      setPosition(db, {
        mpId,
        position,
        date: position === "no_reply" ? null : "2026-11-01",
        ...(position === "no_reply" ? {} : { sourceUrl: "https://example.test/stav" }),
        recordedBy: "Уредник",
      });
    // Only the LATEST position counts: a was for and then against; b was against and then for.
    await record(a.id, "for");
    await record(a.id, "against");
    await record(b.id, "against");
    await record(b.id, "for");
    await record(c.id, "no_reply");

    const counts = await siteCounts(db);

    expect(counts).toEqual(await separately(db));
    expect(counts).toEqual({
      confirmed: 2,
      pending: 1,
      deleted: 1,
      lastNumber: 9,
      organisations: 2,
      experts: 1,
      mpsFor: 1,
      mpsTotal: 3,
    });
  });
});
