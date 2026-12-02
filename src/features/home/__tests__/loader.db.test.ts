import type { ImmutableRequest } from "expo-server";

import type { AnyDb } from "@/db/atomic.server";
import { supporters } from "@/db/schema";
import { retentionGuard } from "@/lib/retention.server";
import { seedSupporter } from "@/test/fixtures";
import { testDb } from "@/test/pglite";

import { homeLoader } from "../loader";

// `mock` in the name lets the `jest.mock` factories below read it when the loader asks for the
// database and for its housekeeping. The real one is a guard that runs once an hour per instance;
// each test gets a fresh guard, so each can see it run.
let mockDb: AnyDb;
let close: () => Promise<void>;
let mockTouch: ReturnType<typeof retentionGuard>;

jest.mock("@/lib/env.server", () => ({
  ...jest.requireActual("@/lib/env.server"),
  requireDb: () => mockDb,
}));
jest.mock("@/lib/retention.server", () => ({
  ...jest.requireActual("@/lib/retention.server"),
  touchRetention: (...args: Parameters<ReturnType<typeof retentionGuard>>) => mockTouch(...args),
}));

const ORIGINAL_ENV = process.env;
const DAY_MS = 24 * 60 * 60 * 1000;

beforeAll(async () => {
  ({ db: mockDb, close } = await testDb());
});
afterAll(async () => {
  await close();
});
beforeEach(() => {
  mockTouch = retentionGuard();
  process.env = { ...ORIGINAL_ENV, NODE_ENV: "test", DATABASE_URL: "postgres://x:y@db.test/z" };
  delete process.env.SAMPLE_DATA;
});
afterEach(() => {
  process.env = ORIGINAL_ENV;
  jest.restoreAllMocks();
});

describe("homeLoader: the housekeeping the privacy page promises", () => {
  it("deletes the pending pledges past their 7 days on the way, and still answers with the counts", async () => {
    await seedSupporter(mockDb, { confirmExpiresAt: new Date(Date.now() - DAY_MS) });
    await seedSupporter(mockDb, { status: "confirmed", number: 1 });
    await seedSupporter(mockDb, { confirmExpiresAt: new Date(Date.now() + DAY_MS) });

    const data = await homeLoader({ url: "https://site.test/" } as ImmutableRequest, {});

    expect((await mockDb.select().from(supporters)).length).toBe(2);
    expect(data.counts.supporters).toBe(1);
    expect(data.isSample).toBe(false);
  });

  it("starts the housekeeping beside the count queries, not before them", async () => {
    const select = jest.spyOn(mockDb, "select");
    let selectsStarted = -1;
    const guard = retentionGuard();
    mockTouch = async (...args) => {
      selectsStarted = select.mock.calls.length;
      return guard(...args);
    };

    await homeLoader({ url: "https://site.test/" } as ImmutableRequest, {});

    // The counts had been asked for by the time it began: the page did not wait for it first.
    expect(selectsStarted).toBeGreaterThan(0);
  });

  it("never fails the page when the housekeeping fails, and says so in the log", async () => {
    const confirmed = (await mockDb.select().from(supporters)).filter(
      (row) => row.status === "confirmed",
    );
    const log = jest.spyOn(console, "error").mockImplementation(() => undefined);
    // The retention is the one `execute` of this page; the counts go through `select`.
    jest.spyOn(mockDb, "execute").mockImplementation(() => {
      throw new Error("boom");
    });

    const data = await homeLoader({ url: "https://site.test/" } as ImmutableRequest, {});

    expect(confirmed.length).toBeGreaterThan(0);
    expect(data.counts.supporters).toBe(confirmed.length);
    expect(log).toHaveBeenCalledWith("retention failed:", expect.any(String));
  });
});
