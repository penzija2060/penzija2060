import { count, eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { roadmapItems } from "@/db/schema";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { ROADMAP_SEED, type RoadmapSeedItem } from "../data/seed";
import { demands, lastUpdated, milestones, setStatus, upsertSeed } from "../repository.server";

let db: AnyDb;
let close: () => Promise<void>;

beforeEach(async () => {
  ({ db, close } = await testDb());
});
afterEach(async () => {
  await close();
});

const rowCount = async () => {
  const [row] = await db.select({ total: count() }).from(roadmapItems);
  return row?.total ?? 0;
};

const row = async (key: string) => {
  const [found] = await db.select().from(roadmapItems).where(eq(roadmapItems.key, key));
  return must(found, key);
};

const withTitle = (key: string, mk: string, en: string): RoadmapSeedItem[] =>
  ROADMAP_SEED.map((item) => (item.key === key ? { ...item, title: { mk, en } } : item));

describe("upsertSeed", () => {
  it("inserts the 21 items once: seeding twice leaves 21 rows", async () => {
    expect(await upsertSeed(db, ROADMAP_SEED)).toBe(21);
    expect(await upsertSeed(db, ROADMAP_SEED)).toBe(21);

    expect(await rowCount()).toBe(21);
    expect(await milestones(db)).toHaveLength(10);
    expect(await demands(db)).toHaveLength(11);
  });

  it("inserts a row with the seed's status, progress and the URL of its first source", async () => {
    await upsertSeed(db, ROADMAP_SEED);

    const supporters = await row("milestone-2");
    expect(supporters).toMatchObject({ status: "current", target: 1000, progress: 0, date: null });
    expect(supporters.sourceUrl).toBeNull();
    // Milestone 3 cites the ENER draft first.
    expect((await row("milestone-3")).sourceUrl).toBe("https://ener.gov.mk/");
  });

  it("keeps the status, progress and date a reviewer set, and the row's updated_at", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    await setStatus(db, "milestone-2", { status: "done", progress: 1000, date: "2026-12-20" });
    const before = await row("milestone-2");

    await upsertSeed(db, ROADMAP_SEED);

    const after = await row("milestone-2");
    expect(after).toMatchObject({ status: "done", progress: 1000, date: "2026-12-20" });
    expect(after.updatedAt.getTime()).toBe(before.updatedAt.getTime());
    expect(await rowCount()).toBe(21);
  });

  it("still updates the content of a row whose status was changed: a corrected title", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    await setStatus(db, "milestone-2", { status: "done", progress: 1000 });

    await upsertSeed(db, withTitle("milestone-2", "Нов наслов", "A new title"));

    expect(await row("milestone-2")).toMatchObject({
      titleMk: "Нов наслов",
      titleEn: "A new title",
      status: "done",
      progress: 1000,
    });
  });

  it("adds an item that a later seed introduces, with its own status", async () => {
    const [first, ...rest] = ROADMAP_SEED;
    await upsertSeed(db, rest);
    expect(await rowCount()).toBe(20);

    await upsertSeed(db, [must(first, "first item"), ...rest]);

    expect(await rowCount()).toBe(21);
    expect((await row(must(first, "first item").key)).status).toBe("current");
  });

  it("does nothing, and says so, for an empty seed", async () => {
    expect(await upsertSeed(db, [])).toBe(0);
    expect(await rowCount()).toBe(0);
  });
});

describe("setStatus", () => {
  it("changes only the fields it is given and moves updated_at forward", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    await db.update(roadmapItems).set({ updatedAt: new Date("2026-01-01T00:00:00Z") });

    expect(await setStatus(db, "milestone-4", { progress: 3 })).toBe(true);
    expect(await row("milestone-4")).toMatchObject({ status: "next", progress: 3, date: null });

    expect(await setStatus(db, "milestone-4", { status: "current", date: "2026-12-01" })).toBe(
      true,
    );
    const updated = await row("milestone-4");
    expect(updated).toMatchObject({ status: "current", progress: 3, date: "2026-12-01" });
    expect(updated.updatedAt.getTime()).toBeGreaterThan(Date.parse("2026-01-01T00:00:00Z"));
    // The other rows keep their date.
    expect((await row("milestone-5")).updatedAt.toISOString()).toBe("2026-01-01T00:00:00.000Z");
  });

  it("reports an unknown key instead of silently doing nothing, and ignores an empty patch", async () => {
    await upsertSeed(db, ROADMAP_SEED);

    expect(await setStatus(db, "milestone-99", { status: "done" })).toBe(false);
    expect(await setStatus(db, "milestone-2", {})).toBe(false);
    expect(await rowCount()).toBe(21);
  });
});

describe("lastUpdated", () => {
  it("is null while there is nothing", async () => {
    expect(await lastUpdated(db)).toBeNull();
  });

  it("is the time of the latest status change, as an ISO string, and a re-seed does not move it", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    await db.update(roadmapItems).set({ updatedAt: new Date("2026-01-01T00:00:00Z") });
    expect(await lastUpdated(db)).toBe("2026-01-01T00:00:00.000Z");

    const startedAt = Date.now();
    await setStatus(db, "milestone-2", { status: "done" });
    const changedAt = Date.now();

    const latest = must(await lastUpdated(db), "the last update");
    expect(Date.parse(latest)).toBeGreaterThanOrEqual(startedAt - 1);
    expect(Date.parse(latest)).toBeLessThanOrEqual(changedAt + 1);

    await upsertSeed(db, ROADMAP_SEED);
    expect(await lastUpdated(db)).toBe(latest);
  });
});
