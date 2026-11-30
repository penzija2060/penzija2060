import type { ImmutableRequest } from "expo-server";

import type { AnyDb } from "@/db/atomic.server";
import { seedMp } from "@/test/fixtures";
import { testDb } from "@/test/pglite";

import { mpsLoader } from "../loader";
import { setPosition } from "../repository.server";

// `mock` in the name lets the `jest.mock` factory below read it when the loader asks for the database.
let mockDb: AnyDb;
let close: () => Promise<void>;

jest.mock("@/lib/env.server", () => ({
  ...jest.requireActual("@/lib/env.server"),
  requireDb: () => mockDb,
}));

const ORIGINAL_ENV = process.env;
const request = (path: string) => ({ url: `https://site.test${path}` }) as ImmutableRequest;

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

describe("mpsLoader against the database", () => {
  it("lists the active members with where they stand, and is not a sample", async () => {
    const a = await seedMp(mockDb, { name: "Име Едно", party: "ВЛЕН" });
    await seedMp(mockDb, { name: "Име Две", party: "Левица" });
    await seedMp(mockDb, { name: "Неактивно", party: "Левица", active: false });
    await setPosition(mockDb, {
      mpId: a.id,
      position: "for",
      date: "2026-12-12",
      sourceUrl: "https://example.test/izjava",
      note: "внатрешна белешка",
      recordedBy: "рецензент-1",
    });

    const data = await mpsLoader(request("/en/pratenici?partija=%D0%92%D0%9B%D0%95%D0%9D"), {});

    expect(data).toMatchObject({ language: "en", party: "ВЛЕН", isSample: false });
    expect(data.rows.map((row) => `${row.name}:${row.position}`)).toEqual([
      "Име Едно:for",
      "Име Две:no_reply",
    ]);
    // Only what the page shows: never the note or the reviewer's name.
    const text = JSON.stringify(data);
    expect(text).not.toContain("внатрешна белешка");
    expect(text).not.toContain("рецензент-1");
  });
});
