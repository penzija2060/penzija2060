import { GET } from "@/app/api/health+api";
import type { AnyDb } from "@/db/atomic.server";
import { supporters } from "@/db/schema";
import { seedSupporter } from "@/test/fixtures";
import { testDb } from "@/test/pglite";

// `mock` in the name lets the `jest.mock` factory below read it when the route asks for the database.
let mockDb: AnyDb;
let close: () => Promise<void>;

jest.mock("@/db/client.server", () => ({ createDb: () => mockDb }));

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

describe("GET /api/health", () => {
  it("answers { ok, db: true } and, on the way, deletes what a probe's visit may delete: expired pledges", async () => {
    await seedSupporter(mockDb, { confirmExpiresAt: new Date(Date.now() - DAY_MS) });
    await seedSupporter(mockDb, { status: "confirmed", number: 1 });

    const response = await GET();

    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true, db: true });
    expect((await mockDb.select().from(supporters)).length).toBe(1);
  });

  it("does not look for a database, and runs nothing, in sample mode", async () => {
    process.env = { ...ORIGINAL_ENV, NODE_ENV: "development" };
    delete process.env.DATABASE_URL;

    const response = await GET();

    expect(await response.json()).toEqual({ ok: true, db: false });
  });
});
