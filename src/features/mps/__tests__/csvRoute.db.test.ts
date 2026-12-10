import type { AnyDb } from "@/db/atomic.server";
import { seedMp } from "@/test/fixtures";
import { testDb } from "@/test/pglite";

import { handleMpsCsv } from "../csv.server";
import { recordLetter, setPosition } from "../repository.server";

// `mock` in the name lets the `jest.mock` factory below read it when the route asks for the database.
let mockDb: AnyDb;
let close: () => Promise<void>;

jest.mock("@/lib/env.server", () => ({
  ...jest.requireActual("@/lib/env.server"),
  requireDb: () => mockDb,
}));

const ORIGINAL_ENV = process.env;
const BOM = "\uFEFF";
const get = (query = "") =>
  handleMpsCsv(new Request(`https://site.test/api/csv/pratenici${query}`));
// The body as text WITH its byte-order mark: `Response.text()` decodes UTF-8 and drops a leading one.
const textOf = async (response: Response) =>
  new TextDecoder("utf-8", { ignoreBOM: true }).decode(await response.arrayBuffer());

beforeAll(async () => {
  ({ db: mockDb, close } = await testDb());
});
afterAll(async () => {
  await close();
});
beforeEach(() => {
  // A configured database: not sample mode.
  process.env = { ...ORIGINAL_ENV, NODE_ENV: "test", DATABASE_URL: "postgres://x:y@db.test/z" };
  delete process.env.SAMPLE_DATA;
});
afterEach(() => {
  process.env = ORIGINAL_ENV;
});

describe("GET /api/csv/pratenici", () => {
  it("is a UTF-8 download that starts with a byte-order mark, cached for five minutes", async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(response.headers.get("Content-Disposition")).toBe(
      'attachment; filename="pratenici-penzija-2060.csv"',
    );
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=300");
    expect([...new Uint8Array(await response.arrayBuffer()).slice(0, 3)]).toEqual([
      0xef, 0xbb, 0xbf,
    ]);
  });

  it("has the seven columns, and only a header while the table is empty", async () => {
    expect(await textOf(await get())).toBe(
      `${BOM}name,group,constituency,email,position,date,source\r\n`,
    );
  });

  it("lists the members as the page does: ordered, with the Macedonian label, date and source", async () => {
    const a = await seedMp(db(), { name: "Ана Аноска", party: "Б", constituency: "ИЕ 2" });
    await seedMp(db(), {
      name: "Борис Борисов",
      party: "А",
      constituency: "ИЕ 1",
      email: "Boris.B@sobranie.mk",
    });
    await setPosition(db(), {
      mpId: a.id,
      position: "partial",
      date: "2026-12-05",
      sourceUrl: "https://example.test/izjava",
      recordedBy: "Рецензент",
    });

    expect(await textOf(await get())).toBe(
      [
        `${BOM}name,group,constituency,email,position,date,source`,
        "Борис Борисов,А,ИЕ 1,Boris.B@sobranie.mk,без одговор,,",
        "Ана Аноска,Б,ИЕ 2,,делумно,2026-12-05,https://example.test/izjava",
        "",
      ].join("\r\n"),
    );
  });

  it("neutralises a name that a spreadsheet would run as a formula", async () => {
    await seedMp(db(), { name: "=SUM(1+1)", party: "Ф" });
    await seedMp(db(), { name: "@cmd", party: "Ф" });

    const text = await textOf(await get("?partija=Ф"));
    expect(text).toContain("'=SUM(1+1),Ф,");
    expect(text).toContain("'@cmd,Ф,");
    expect(text).not.toMatch(/(^|\n)=SUM/);
  });

  it("filters by party, and only by an exact one", async () => {
    await seedMp(db(), { name: "Име Едно", party: "ВЛЕН" });
    await seedMp(db(), { name: "Име Две", party: "Левица" });

    const only = await textOf(await get(`?partija=${encodeURIComponent("ВЛЕН")}`));
    expect(only).toContain("Име Едно");
    expect(only).not.toContain("Име Две");

    // A party that is not there is an empty list, not everybody.
    expect(await textOf(await get("?partija=ВЛ"))).toBe(
      `${BOM}name,group,constituency,email,position,date,source\r\n`,
    );
  });

  it("shows 'no reply' for a member who was written to and has not answered", async () => {
    const mp = await seedMp(db(), { name: "Име Три", party: "Група", constituency: "ИЕ 1" });
    await recordLetter(db(), [mp.id], "2026-12-03", "Рецензент");

    expect(await textOf(await get("?partija=Група"))).toContain("Име Три,Група,ИЕ 1,");
  });
});

// The helper is a function so the `beforeAll` has run when a test reads it.
function db(): AnyDb {
  return mockDb;
}
