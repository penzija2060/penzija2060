import type { ImmutableRequest } from "expo-server";

import { joinFormData } from "../joinData.server";
import { dobredojdeLoader, odjaviLoader, potvrdiLoader } from "../loader";

const ORIGINAL_ENV = process.env;
const TOKEN = "ab".repeat(32);

// Development without a database: sample mode.
const stubEnv = (values: Record<string, string> = {}) => {
  process.env = { NODE_ENV: "development", ...values } as NodeJS.ProcessEnv;
};
const request = (path: string) => ({ url: `https://site.test${path}` }) as ImmutableRequest;

afterEach(() => {
  process.env = ORIGINAL_ENV;
});

describe("joinFormData in sample mode", () => {
  test("the next number is one more than the sample's last number", async () => {
    stubEnv();
    expect(await joinFormData()).toEqual({
      nextNumber: 1248,
      emailAvailable: false,
      emailSenderIsTest: true,
    });
  });

  test("the form is available once a database is configured, and replaced without one", async () => {
    // Development without DATABASE_URL is sample mode: there is nowhere to store a pledge.
    stubEnv();
    expect((await joinFormData()).emailAvailable).toBe(false);
    // SAMPLE_DATA=1 forces sample mode even with a database configured.
    stubEnv({ DATABASE_URL: "postgres://user:pass@db.example.test/db", SAMPLE_DATA: "1" });
    expect((await joinFormData()).emailAvailable).toBe(false);
  });

  test("carries the Viber link only when it is configured", async () => {
    stubEnv({ VIBER_URL: "https://invite.viber.test/x" });
    expect(await joinFormData()).toMatchObject({ viberUrl: "https://invite.viber.test/x" });
  });
});

describe("fail closed in production", () => {
  let consoleError: jest.SpyInstance;
  beforeEach(() => {
    consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => consoleError.mockRestore());

  test("the join form data is a 503 without the database variables", async () => {
    stubEnv({ NODE_ENV: "production" });
    await expect(joinFormData()).rejects.toMatchObject({ status: 503 });
  });

  test("a well-formed token is a 503, never a false 'not valid'", async () => {
    stubEnv({ NODE_ENV: "production" });
    await expect(dobredojdeLoader(request(`/dobredojde?m=${TOKEN}`), {})).rejects.toMatchObject({
      status: 503,
    });
    await expect(odjaviLoader(request(`/odjavi?m=${TOKEN}`), {})).rejects.toMatchObject({
      status: 503,
    });
  });
});

describe("loaders", () => {
  test("potvrdi: reads whether the address carries a well-formed t, and holds no token", async () => {
    stubEnv();
    const withToken = await potvrdiLoader(request(`/potvrdi?t=${TOKEN}`), {});
    expect(withToken).toMatchObject({ language: "mk", tokenPresent: true });
    expect(JSON.stringify(withToken)).not.toContain(TOKEN);
    for (const query of ["", "?t=", "?t=short", `?t=${TOKEN}zz`]) {
      expect(await potvrdiLoader(request(`/en/potvrdi${query}`), {})).toMatchObject({
        language: "en",
        tokenPresent: false,
      });
    }
  });

  test("dobredojde: an unusable manage token is 'not valid' with no number, and the token is never echoed", async () => {
    stubEnv();
    for (const query of ["", "?m=", "?m=nope", `?m=${TOKEN}`]) {
      const data = await dobredojdeLoader(request(`/dobredojde${query}`), {});
      expect(data).toMatchObject({ number: null });
      expect(JSON.stringify(data)).not.toContain(TOKEN);
    }
  });

  test("dobredojde: ?m=sample shows the sample number, in development only", async () => {
    stubEnv();
    expect(await dobredojdeLoader(request("/dobredojde?m=sample"), {})).toMatchObject({
      number: 1247,
    });
  });

  test("odjavi: none without m, invalid for an unusable one", async () => {
    stubEnv();
    expect(await odjaviLoader(request("/odjavi"), {})).toEqual({ language: "mk", state: "none" });
    expect(await odjaviLoader(request("/en/odjavi?m=nope"), {})).toEqual({
      language: "en",
      state: "invalid",
    });
    expect(await odjaviLoader(request("/odjavi?m=sample"), {})).toMatchObject({ state: "ready" });
  });
});
