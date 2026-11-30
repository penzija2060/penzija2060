import type { ImmutableRequest } from "expo-server";

import { mpsLoader } from "../loader";
import { tally } from "../utils/tally";

const ORIGINAL_ENV = process.env;

const stubEnv = (values: Record<string, string> = {}) => {
  process.env = { NODE_ENV: "development", ...values } as NodeJS.ProcessEnv;
};
const request = (path: string) => ({ url: `https://site.test${path}` }) as ImmutableRequest;

afterEach(() => {
  process.env = ORIGINAL_ENV;
});

describe("mpsLoader in sample mode (development without a database)", () => {
  it("serves made-up members covering all four positions, and says it is a sample", async () => {
    stubEnv();
    const data = await mpsLoader(request("/pratenici"), {});

    expect(data.isSample).toBe(true);
    expect(data.language).toBe("mk");
    expect(data.party).toBeNull();
    expect(data.rows.length).toBeGreaterThanOrEqual(3);
    expect(data.rows.every((row) => row.name.startsWith("Име Презиме"))).toBe(true);
    const counts = tally(data.rows);
    expect(counts.for).toBeGreaterThan(0);
    expect(counts.against).toBeGreaterThan(0);
    expect(counts.partial).toBeGreaterThan(0);
    expect(counts.noReply).toBeGreaterThan(0);
  });

  it("is in English under /en", async () => {
    stubEnv();
    expect((await mpsLoader(request("/en/pratenici"), {})).language).toBe("en");
  });

  it("takes the party of ?partija= when the rows have it, and nothing otherwise", async () => {
    stubEnv();
    const all = await mpsLoader(request("/pratenici"), {});
    const party = all.rows[0]?.party ?? "";

    expect(
      (await mpsLoader(request(`/pratenici?partija=${encodeURIComponent(party)}`), {})).party,
    ).toBe(party);
    expect((await mpsLoader(request("/pratenici?partija=Непозната"), {})).party).toBeNull();
    expect((await mpsLoader(request("/pratenici?partija="), {})).party).toBeNull();
  });

  it("is plain JSON, which is all a loader may return", async () => {
    stubEnv();
    const data = await mpsLoader(request("/pratenici"), {});
    expect(JSON.parse(JSON.stringify(data))).toEqual(data);
  });

  it("never serves sample data because a variable is missing: production without a database is a 503", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    stubEnv({ NODE_ENV: "production" });

    await expect(mpsLoader(request("/pratenici"), {})).rejects.toMatchObject({ status: 503 });
    consoleError.mockRestore();
  });
});
