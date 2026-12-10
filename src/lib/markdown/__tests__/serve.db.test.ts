import type { AnyDb } from "@/db/atomic.server";
import { seedMp } from "@/test/fixtures";
import { testDb } from "@/test/pglite";

import { renderMarkdown } from "../serve.server";

const ORIGIN = "https://site.test";

let db: AnyDb;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await testDb());
});
afterAll(async () => {
  await close();
});

describe("renderMarkdown", () => {
  it("reads the members from the database for /pratenici", async () => {
    const mp = await seedMp(db);
    const markdown = await renderMarkdown("/pratenici", "mk", ORIGIN, db);
    expect(markdown).toContain(mp.name);
  });

  it("renders the pages that read nothing without touching the database", async () => {
    expect(await renderMarkdown("/recept/3", "en", ORIGIN)).toMatch(/^# /);
    expect(await renderMarkdown("/izvori", "mk", ORIGIN)).toMatch(/^# /);
  });

  it("is null for an address that is not a public page", async () => {
    expect(await renderMarkdown("/nema", "mk", ORIGIN)).toBeNull();
    expect(await renderMarkdown("/pregled", "mk", ORIGIN)).toBeNull();
    expect(await renderMarkdown("/recept/11", "mk", ORIGIN)).toBeNull();
  });
});
