import type { ImmutableRequest } from "expo-server";

import type { AnyDb } from "@/db/atomic.server";
import { supporters } from "@/db/schema";
import { seedSupporter } from "@/test/fixtures";
import { testDb } from "@/test/pglite";

import { homeLoader } from "../loader";

// `mock` in the name lets the `jest.mock` factory below read it when the loader asks for the database.
let mockDb: AnyDb;
let close: () => Promise<void>;

jest.mock("@/lib/env.server", () => ({
  ...jest.requireActual("@/lib/env.server"),
  requireDb: () => mockDb,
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
  process.env = { ...ORIGINAL_ENV, NODE_ENV: "test", DATABASE_URL: "postgres://x:y@db.test/z" };
  delete process.env.SAMPLE_DATA;
});
afterEach(() => {
  process.env = ORIGINAL_ENV;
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
});
