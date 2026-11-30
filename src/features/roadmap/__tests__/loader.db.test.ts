import type { ImmutableRequest } from "expo-server";

import type { AnyDb } from "@/db/atomic.server";
import { roadmapItems } from "@/db/schema";
import { seedEndorsement, seedMp, seedSupporter } from "@/test/fixtures";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { ROADMAP_SEED } from "../data/seed";
import { pathLoader } from "../loader";
import { setStatus, upsertSeed } from "../repository.server";

// `mock` in the name lets the `jest.mock` factory below read it when the loader asks for the database.
let mockDb: AnyDb;
let close: () => Promise<void>;

// The loader asks `requireDb()` for the database; here that is the in-memory one.
jest.mock("@/lib/env.server", () => ({
  ...jest.requireActual("@/lib/env.server"),
  requireDb: () => mockDb,
}));

const ORIGINAL_ENV = process.env;
const REVIEWER = "Рецензент";
const request = { url: "https://site.test/patot" } as ImmutableRequest;

beforeEach(async () => {
  ({ db: mockDb, close } = await testDb());
  // A configured database: not sample mode.
  process.env = { ...ORIGINAL_ENV, NODE_ENV: "test", DATABASE_URL: "postgres://x:y@db.test/z" };
  delete process.env.SAMPLE_DATA;
});
afterEach(async () => {
  process.env = ORIGINAL_ENV;
  await close();
});

describe("pathLoader against the database", () => {
  it("shows the live counts as progress, whatever the table stored for those milestones", async () => {
    await upsertSeed(mockDb, ROADMAP_SEED);
    // The reviewer's stored numbers for the three counted milestones are not what the page shows.
    for (const key of ["milestone-2", "milestone-4", "milestone-5"]) {
      await setStatus(mockDb, key, { progress: 999 }, REVIEWER);
    }
    await seedSupporter(mockDb, { status: "confirmed", number: 1 });
    await seedSupporter(mockDb, { status: "confirmed", number: 2 });
    await seedSupporter(mockDb); // pending: not counted
    await seedEndorsement(mockDb, { status: "approved" });
    await seedEndorsement(mockDb); // pending: not counted
    await seedMp(mockDb);

    const data = await pathLoader(request, {});
    const progress = (key: string) => data.milestones.find((item) => item.key === key)?.progress;

    expect(data.isSample).toBe(false);
    expect(progress("milestone-2")).toBe(2);
    expect(progress("milestone-4")).toBe(1);
    expect(progress("milestone-5")).toBe(0);
    // The others keep what the table says.
    expect(progress("milestone-9")).toBe(0);
  });

  it("returns the milestones and the demands apart, in order, with the join form's next number", async () => {
    await upsertSeed(mockDb, ROADMAP_SEED);
    await seedSupporter(mockDb, { status: "confirmed", number: 41 });

    const data = await pathLoader(request, {});

    expect(data.milestones).toHaveLength(10);
    expect(data.demands).toHaveLength(11);
    expect(data.milestones[0]?.key).toBe("milestone-1");
    expect(data.join.nextNumber).toBe(42);
  });

  it("dates the page by the latest status change, and by nothing when the table is empty", async () => {
    expect((await pathLoader(request, {})).updatedAt).toBeNull();

    await upsertSeed(mockDb, ROADMAP_SEED);
    await mockDb.update(roadmapItems).set({ updatedAt: new Date("2026-01-01T00:00:00Z") });
    await setStatus(mockDb, "milestone-1", { status: "done", date: "2026-12-12" }, REVIEWER);

    const updatedAt = must((await pathLoader(request, {})).updatedAt, "updatedAt");
    expect(Date.parse(updatedAt)).toBeGreaterThan(Date.parse("2026-06-01T00:00:00Z"));
  });
});
