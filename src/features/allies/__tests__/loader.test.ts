import type { ImmutableRequest } from "expo-server";

import { alliesLoader } from "../loader";

const ORIGINAL_ENV = process.env;

const stubEnv = (values: Record<string, string> = {}) => {
  process.env = { NODE_ENV: "development", ...values } as NodeJS.ProcessEnv;
};
const request = (path: string) => ({ url: `https://site.test${path}` }) as ImmutableRequest;

afterEach(() => {
  process.env = ORIGINAL_ENV;
});

describe("alliesLoader in sample mode (development without a database)", () => {
  it("serves the sample organisations and experts, first signers first, and says it is a sample", async () => {
    stubEnv();
    const data = await alliesLoader(request("/sojuznici"), {});

    expect(data.isSample).toBe(true);
    expect(data.language).toBe("mk");
    expect(data.organisations.map((row) => row.slug)).toEqual([
      "zdruzenie-primer",
      "institut-za-primeri",
    ]);
    expect(data.experts.map((row) => row.slug)).toEqual(["ime-prezime-1", "ime-prezime-2"]);
  });

  it("is in English under /en", async () => {
    stubEnv();
    expect((await alliesLoader(request("/en/sojuznici"), {})).language).toBe("en");
  });

  it("carries the public fields only: no address, no reason, no reviewer", async () => {
    stubEnv();
    const data = await alliesLoader(request("/sojuznici"), {});

    const text = JSON.stringify(data);
    for (const secret of ["primer.example", "reviewer", "contactEmail", "verified", 'sample"']) {
      expect(text).not.toContain(secret);
    }
    expect(Object.keys(data.organisations[0] ?? {}).sort()).toEqual(
      ["name", "signedAt", "slug", "title"].sort(),
    );
  });

  it("is plain JSON, which is all a loader may return", async () => {
    stubEnv();
    const data = await alliesLoader(request("/sojuznici"), {});
    expect(JSON.parse(JSON.stringify(data))).toEqual(data);
  });

  it("never serves sample data because a variable is missing: production without a database is a 503", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    stubEnv({ NODE_ENV: "production" });

    await expect(alliesLoader(request("/sojuznici"), {})).rejects.toMatchObject({ status: 503 });
    consoleError.mockRestore();
  });
});
