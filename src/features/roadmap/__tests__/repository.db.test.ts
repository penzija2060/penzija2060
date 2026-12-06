import { count, eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { roadmapItems } from "@/db/schema";
import { RuleError } from "@/lib/rules";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { ROADMAP_SEED, type RoadmapSeedItem } from "../data/seed";
import { demands, lastUpdated, milestones, setStatus, upsertSeed } from "../repository.server";

const REVIEWER = "Рецензент";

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
    expect((await row("milestone-3")).sourceUrl).toBe(
      "https://ener.gov.mk/Default.aspx?item=pub_regulation&subitem=view_reg_detail&itemid=124648",
    );
  });

  it("keeps the status, progress and date a reviewer set, and the row's updated_at", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    await setStatus(
      db,
      "milestone-2",
      { status: "done", progress: 1000, date: "2026-12-20" },
      REVIEWER,
    );
    const before = await row("milestone-2");

    await upsertSeed(db, ROADMAP_SEED);

    const after = await row("milestone-2");
    expect(after).toMatchObject({
      status: "done",
      progress: 1000,
      date: "2026-12-20",
      updatedBy: REVIEWER,
    });
    expect(after.updatedAt.getTime()).toBe(before.updatedAt.getTime());
    expect(await rowCount()).toBe(21);
  });

  it("still updates the content of a row whose status was changed: a corrected title", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    await setStatus(db, "milestone-2", { status: "done", progress: 1000 }, REVIEWER);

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

    await setStatus(db, "milestone-4", { progress: 3 }, REVIEWER);
    expect(await row("milestone-4")).toMatchObject({ status: "next", progress: 3, date: null });

    await setStatus(db, "milestone-4", { status: "current", date: "2026-12-01" }, REVIEWER);
    const updated = await row("milestone-4");
    expect(updated).toMatchObject({ status: "current", progress: 3, date: "2026-12-01" });
    expect(updated.updatedAt.getTime()).toBeGreaterThan(Date.parse("2026-01-01T00:00:00Z"));
    // The other rows keep their date.
    expect((await row("milestone-5")).updatedAt.toISOString()).toBe("2026-01-01T00:00:00.000Z");
  });

  it("clears the progress and the date with null, and leaves the status", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    await setStatus(
      db,
      "milestone-4",
      { status: "current", progress: 3, date: "2026-12-01" },
      REVIEWER,
    );

    await setStatus(db, "milestone-4", { progress: null, date: null }, REVIEWER);

    expect(await row("milestone-4")).toMatchObject({
      status: "current",
      progress: null,
      date: null,
    });
  });

  it("records who made the change, trimmed, and moves it with every change", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    expect((await row("milestone-4")).updatedBy).toBeNull();

    await setStatus(db, "milestone-4", { status: "current" }, "  Уредник Еден ");
    expect((await row("milestone-4")).updatedBy).toBe("Уредник Еден");

    await setStatus(db, "milestone-4", { progress: 3 }, "Уредник Два");
    expect((await row("milestone-4")).updatedBy).toBe("Уредник Два");
    // The other items stay as they were.
    expect((await row("milestone-5")).updatedBy).toBeNull();
  });

  it("refuses an empty reviewer as a bug of the caller, not a rule a reviewer broke, and writes nothing", async () => {
    await upsertSeed(db, ROADMAP_SEED);

    for (const name of ["", "   "]) {
      const error = await setStatus(db, "milestone-4", { status: "current" }, name).catch(
        (caught: unknown) => caught,
      );
      expect(error).toBeInstanceOf(Error);
      expect(error).not.toBeInstanceOf(RuleError);
      expect(String(error)).toMatch(/reviewer/i);
    }
    expect(await row("milestone-4")).toMatchObject({ status: "next", updatedBy: null });
  });

  // A reviewer can pick a status that belongs to the other kind, or mistype a number or a date:
  // the table is only written with what its kind allows.
  const codeOf = async (promise: Promise<unknown>) => {
    const error = await promise.then(
      () => null,
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(RuleError);
    return (error as RuleError).code;
  };

  it("refuses an unknown key and an empty patch, with a code, and writes nothing", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    const before = await row("milestone-2");

    expect(await codeOf(setStatus(db, "milestone-99", { status: "done" }, REVIEWER))).toBe(
      "item_unknown",
    );
    expect(await codeOf(setStatus(db, "milestone-2", {}, REVIEWER))).toBe("empty_patch");

    expect(await rowCount()).toBe(21);
    expect((await row("milestone-2")).updatedAt).toEqual(before.updatedAt);
  });

  it("accepts only the statuses of the item's own kind", async () => {
    await upsertSeed(db, ROADMAP_SEED);

    // A milestone is done | current | next | later; a demand none | draft | partial | here | proposal.
    expect(await codeOf(setStatus(db, "milestone-3", { status: "partial" }, REVIEWER))).toBe(
      "status_invalid",
    );
    expect(await codeOf(setStatus(db, "demand-1", { status: "done" }, REVIEWER))).toBe(
      "status_invalid",
    );
    expect(await codeOf(setStatus(db, "milestone-3", { status: "" }, REVIEWER))).toBe(
      "status_invalid",
    );
    expect((await row("milestone-3")).status).toBe("next");
    expect((await row("demand-1")).status).not.toBe("done");

    await setStatus(db, "demand-1", { status: "partial" }, REVIEWER);
    await setStatus(db, "milestone-3", { status: "later" }, REVIEWER);
    expect((await row("demand-1")).status).toBe("partial");
    expect((await row("milestone-3")).status).toBe("later");
  });

  it("takes a count of any size a column holds, not a percentage, and refuses a negative or fractional one", async () => {
    await upsertSeed(db, ROADMAP_SEED);

    await setStatus(db, "milestone-2", { progress: 1000 }, REVIEWER);
    expect((await row("milestone-2")).progress).toBe(1000);

    for (const progress of [-1, 1.5, Number.NaN, 2_147_483_648]) {
      expect(await codeOf(setStatus(db, "milestone-2", { progress }, REVIEWER))).toBe(
        "progress_invalid",
      );
    }
    expect((await row("milestone-2")).progress).toBe(1000);
  });

  it("refuses a date that is not a day", async () => {
    await upsertSeed(db, ROADMAP_SEED);

    for (const date of ["03.12.2026", "2026-02-30", "", "2026-12-3"]) {
      expect(await codeOf(setStatus(db, "milestone-2", { date }, REVIEWER))).toBe("date_invalid");
    }
    expect((await row("milestone-2")).date).toBeNull();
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
    await setStatus(db, "milestone-2", { status: "done" }, REVIEWER);
    const changedAt = Date.now();

    const latest = must(await lastUpdated(db), "the last update");
    expect(Date.parse(latest)).toBeGreaterThanOrEqual(startedAt - 1);
    expect(Date.parse(latest)).toBeLessThanOrEqual(changedAt + 1);

    await upsertSeed(db, ROADMAP_SEED);
    expect(await lastUpdated(db)).toBe(latest);
  });
});
