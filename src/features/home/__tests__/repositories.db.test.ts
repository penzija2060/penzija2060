import type { AnyDb } from "@/db/atomic.server";
import { endorsements, mpPositions, roadmapItems } from "@/db/schema";
import { approvedCount } from "@/features/allies/repository.server";
import { mpTally } from "@/features/mps/repository.server";
import { demands, milestones } from "@/features/roadmap/repository.server";
import { ROADMAP_SEED } from "@/features/roadmap/data/seed";
import { seedEndorsement, seedMp } from "@/test/fixtures";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

let db: AnyDb;
let close: () => Promise<void>;

beforeEach(async () => {
  ({ db, close } = await testDb());
});
afterEach(async () => {
  await close();
});

const position = (
  mpId: string,
  value: "for" | "against" | "partial" | "no_reply",
  // Later rows are later positions: the table is append-only.
  extra: Partial<typeof mpPositions.$inferInsert> = {},
) =>
  db.insert(mpPositions).values({
    mpId,
    position: value,
    date: "2026-12-01",
    sourceUrl: "https://example.test/vote",
    recordedBy: "test",
    ...extra,
  });

describe("demands and milestones", () => {
  const seed = async () => {
    await db.insert(roadmapItems).values(
      // Inserted in reverse, so the query's ordering is what puts them right.
      [...ROADMAP_SEED].reverse().map((item) => ({
        key: item.key,
        kind: item.kind,
        lane: item.lane,
        order: item.order,
        titleMk: item.title.mk,
        titleEn: item.title.en,
        textMk: item.text.mk,
        textEn: item.text.en,
        status: item.status,
        ...(item.kind === "milestone" && item.target !== undefined
          ? { target: item.target, progress: item.progress ?? 0 }
          : {}),
      })),
    );
  };

  it("returns the demands of both lanes, 'now' first and each lane in order", async () => {
    await seed();
    const items = await demands(db);

    expect(items).toHaveLength(ROADMAP_SEED.filter((item) => item.kind === "demand").length);
    expect(items.every((item) => item.kind === "demand")).toBe(true);
    const lanes = items.map((item) => item.lane);
    expect(lanes).toEqual([...lanes].sort((a, b) => (a === b ? 0 : a === "now" ? -1 : 1)));
    for (const lane of ["now", "later"] as const) {
      const orders = items.filter((item) => item.lane === lane).map((item) => item.order);
      expect(orders).toEqual([...orders].sort((a, b) => a - b));
    }
  });

  it("maps a row to a plain item: both languages, and only the columns that are set", async () => {
    await seed();
    const [first] = await demands(db);
    const item = must(first, "first demand");

    expect(item.title.mk).not.toBe("");
    expect(item.title.en).not.toBe("");
    expect(item).not.toHaveProperty("target");
    expect(item).not.toHaveProperty("date");
    expect(JSON.parse(JSON.stringify(item))).toEqual(item);

    const withTarget = (await milestones(db)).find((m) => m.target !== undefined);
    expect(must(withTarget, "a milestone with a target").progress).toBe(0);
  });

  it("is empty before anything is seeded", async () => {
    expect(await demands(db)).toEqual([]);
    expect(await milestones(db)).toEqual([]);
  });
});

describe("approvedCount", () => {
  it("counts approved endorsements of the kind, never pending or rejected ones", async () => {
    await seedEndorsement(db);
    await seedEndorsement(db, { status: "approved" });
    await seedEndorsement(db, { status: "approved" });
    await seedEndorsement(db, { status: "rejected" });
    await seedEndorsement(db, { status: "approved", kind: "person" });

    expect(await approvedCount(db, "organisation")).toBe(2);
    expect(await approvedCount(db, "person")).toBe(1);
  });

  it("is zero when there are none", async () => {
    expect(await approvedCount(db, "organisation")).toBe(0);
    expect(await db.select().from(endorsements)).toHaveLength(0);
  });
});

describe("mpTally", () => {
  it("is nothing out of the 120 seats while the table is empty", async () => {
    expect(await mpTally(db)).toEqual({ for: 0, total: 120 });
  });

  it("counts the members whose LATEST position is 'for', among active members", async () => {
    const a = await seedMp(db);
    const b = await seedMp(db);
    const c = await seedMp(db);
    const inactive = await seedMp(db, { active: false });
    // a: for, then against (no longer counted). b: partial, then for (counted). c: for.
    await position(a.id, "for");
    await position(a.id, "against");
    await position(b.id, "partial");
    await position(b.id, "for");
    await position(c.id, "for");
    await position(inactive.id, "for");

    expect(await mpTally(db)).toEqual({ for: 2, total: 3 });
  });

  it("does not count a member with no position, or with no reply", async () => {
    const a = await seedMp(db);
    const b = await seedMp(db);
    await position(b.id, "no_reply", { date: null, sourceUrl: null });

    expect(await mpTally(db)).toEqual({ for: 0, total: 2 });
    expect(a.id).not.toBe(b.id);
  });
});
