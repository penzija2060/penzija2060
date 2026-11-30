import type { ImmutableRequest } from "expo-server";

import { pathLoader } from "../loader";

const ORIGINAL_ENV = process.env;

const stubEnv = (values: Record<string, string> = {}) => {
  process.env = { NODE_ENV: "development", ...values } as NodeJS.ProcessEnv;
};
const request = (path: string) => ({ url: `https://site.test${path}` }) as ImmutableRequest;

afterEach(() => {
  process.env = ORIGINAL_ENV;
});

describe("pathLoader in sample mode (development without a database)", () => {
  it("serves the sample milestones and demands in lane and display order, and says it is a sample", async () => {
    stubEnv();
    const data = await pathLoader(request("/patot"), {});

    expect(data.isSample).toBe(true);
    expect(data.language).toBe("mk");
    expect(data.milestones.map((item) => item.key)).toEqual(
      Array.from({ length: 10 }, (_, i) => `milestone-${i + 1}`),
    );
    expect(data.demands).toHaveLength(11);
    expect(data.demands.every((item) => item.kind === "demand")).toBe(true);
    expect(data.demands.map((item) => item.lane).slice(0, 5)).toEqual(Array(5).fill("now"));
  });

  it("fills the three counted milestones from the sample counts, so the page agrees with the home page", async () => {
    stubEnv();
    const { milestones } = await pathLoader(request("/patot"), {});
    const progress = (key: string) => milestones.find((item) => item.key === key)?.progress;

    expect(progress("milestone-2")).toBe(1247);
    expect(progress("milestone-4")).toBe(2);
    // One of the sample MPs (the table of /pratenici has all four answers) is on record in favour.
    expect(progress("milestone-5")).toBe(1);
  });

  it("dates the page by the sample rows, and carries the join form's data", async () => {
    stubEnv();
    const data = await pathLoader(request("/en/patot"), {});

    expect(data.language).toBe("en");
    expect(data.updatedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(data.join).toEqual({ nextNumber: 1248, emailAvailable: false, emailSenderIsTest: true });
  });

  it("is plain JSON, which is all a loader may return", async () => {
    stubEnv();
    const data = await pathLoader(request("/patot"), {});

    expect(JSON.parse(JSON.stringify(data))).toEqual(data);
  });

  it("never serves sample data because a variable is missing: production without a database is a 503", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    stubEnv({ NODE_ENV: "production" });

    await expect(pathLoader(request("/patot"), {})).rejects.toMatchObject({ status: 503 });
    consoleError.mockRestore();
  });
});
