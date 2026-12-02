import { DrizzleQueryError } from "drizzle-orm";
import { setResponseHeaders } from "expo-server";

import type { AnyDb } from "@/db/atomic.server";
import { endorsements, rateLimits } from "@/db/schema";
import { serverEnv, type ServerEnv } from "@/lib/env.server";
import { checkRateLimit, clientKey } from "@/lib/rateLimit.server";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { handleEndorse, type EndorseDeps } from "../api.server";
import { AGREEMENT_CONSENT_VERSION } from "../data/agreement";

jest.mock("expo-server", () => ({
  ...jest.requireActual("expo-server"),
  setResponseHeaders: jest.fn(),
}));

const ORIGIN = "https://site.test";
const now = new Date("2026-12-01T10:00:00.000Z");

let db: AnyDb;
let close: () => Promise<void>;
let dbCalls: number;
let consoleSpies: jest.SpyInstance[];

const depsWith = (env: Partial<ServerEnv> = {}, database: () => AnyDb = () => db): EndorseDeps => ({
  // The test environment has no DATABASE_URL, which `serverEnv()` reads as sample mode.
  env: { ...serverEnv(), sampleMode: false, ...env },
  db: () => {
    dbCalls += 1;
    return database();
  },
  now: () => now,
});

const post = (body: unknown, headers: Record<string, string | null> = {}, raw?: string) => {
  const all: Record<string, string> = {
    "content-type": "application/json",
    origin: ORIGIN,
    "x-penzija-2060": "1",
  };
  for (const [name, value] of Object.entries(headers)) {
    if (value === null) delete all[name];
    else all[name] = value;
  }
  return new Request(`${ORIGIN}/api/endorse`, {
    method: "POST",
    headers: all,
    body: raw ?? JSON.stringify(body),
  });
};

const valid = (overrides: Record<string, unknown> = {}) => ({
  kind: "organisation",
  name: "Здружение Пример",
  title: "Здружение",
  website: "https://primer.example",
  quote: "Една реченица.",
  contactEmail: " Contact@Example.test ",
  publishConsentVersion: AGREEMENT_CONSENT_VERSION,
  language: "mk",
  website_confirm: "",
  ...overrides,
});

const endorse = (
  body: Record<string, unknown>,
  headers: Record<string, string | null> = {},
  deps = depsWith(),
) => handleEndorse(post(body, headers), deps);

const rows = () => db.select().from(endorsements);

// One database for the file (starting PGlite costs more than the tests do), emptied before each.
beforeAll(async () => {
  ({ db, close } = await testDb());
});
afterAll(async () => {
  await close();
});
beforeEach(async () => {
  await db.delete(endorsements);
  await db.delete(rateLimits);
  dbCalls = 0;
  jest.mocked(setResponseHeaders).mockClear();
  consoleSpies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
    jest.spyOn(console, method).mockImplementation(() => undefined),
  );
});
afterEach(() => {
  for (const spy of consoleSpies) spy.mockRestore();
});

describe("POST /api/endorse: the origin comes first", () => {
  it("answers 403 without our header or from another site, and touches nothing", async () => {
    expect((await endorse(valid(), { "x-penzija-2060": null })).status).toBe(403);
    for (const origin of ["https://evil.test", "http://site.test", `${ORIGIN}.evil.test`]) {
      const response = await endorse(valid(), { origin });
      expect(response.status).toBe(403);
    }
    expect(dbCalls).toBe(0);
    expect(await rows()).toHaveLength(0);
    expect(await db.select().from(rateLimits)).toHaveLength(0);
  });
});

describe("POST /api/endorse: sample mode", () => {
  it("is unavailable, never faked, and does not look for a database", async () => {
    const response = await endorse(valid(), {}, depsWith({ sampleMode: true }));

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, error: "allies.form.unavailable" });
    expect(dbCalls).toBe(0);
  });
});

describe("POST /api/endorse: a valid submission", () => {
  it("creates one pending endorsement with its slug, and answers { ok: true } with nothing else", async () => {
    const response = await endorse(valid());

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true });
    const [row] = await rows();
    expect(row).toMatchObject({
      kind: "organisation",
      name: "Здружение Пример",
      slug: "zdruzhenie-primer",
      title: "Здружение",
      website: "https://primer.example/",
      quote: "Една реченица.",
      contactEmail: "contact@example.test",
      publishConsentVersion: AGREEMENT_CONSENT_VERSION,
      status: "pending",
    });
  });

  it("accepts a person, leaves the optional fields out, and gives a repeated name the next slug", async () => {
    const minimal = {
      kind: "person",
      name: "Име Презиме",
      contactEmail: "p@example.test",
      publishConsentVersion: AGREEMENT_CONSENT_VERSION,
      language: "en",
    };
    expect((await endorse(minimal)).status).toBe(200);
    expect((await endorse(minimal)).status).toBe(200);

    const stored = await rows();
    expect(stored.map((row) => row.slug).sort()).toEqual(["ime-prezime", "ime-prezime-2"]);
    expect(stored[0]).toMatchObject({ kind: "person", title: null, website: null, quote: null });
  });

  it("trims the name and collapses its spaces", async () => {
    await endorse(valid({ name: "  Здружение \n  Пример  " }));
    expect(must((await rows())[0]).name).toBe("Здружение Пример");
  });

  it("logs nothing at all", async () => {
    await endorse(valid());
    for (const spy of consoleSpies) expect(spy).not.toHaveBeenCalled();
  });
});

describe("POST /api/endorse: the honeypot", () => {
  it("gets the normal answer, stores nothing and does not count against the limit", async () => {
    const normal = await endorse(valid({ name: "Нормална" }));
    const trapped = await endorse(valid({ name: "Бот", website_confirm: "https://spam.test" }));

    expect(trapped.status).toBe(200);
    expect(await trapped.json()).toEqual(await normal.json());
    expect((await rows()).map((row) => row.name)).toEqual(["Нормална"]);
  });

  it("is not the real `website` field, which is a legitimate input here", async () => {
    const response = await endorse(valid({ website: "https://real.example/page" }));
    expect(response.status).toBe(200);
    expect(must((await rows())[0]).website).toBe("https://real.example/page");
  });

  it("answers a trapped bot before the limit, so a bot does not use up the window", async () => {
    for (let i = 0; i < 8; i += 1) await endorse(valid({ website_confirm: "x" }));
    expect(await db.select().from(rateLimits)).toHaveLength(0);
  });
});

describe("POST /api/endorse: the rate limit", () => {
  it("allows five submissions an hour per client and answers 429 on the sixth, with a Retry-After", async () => {
    for (let i = 1; i <= 5; i += 1) {
      const response = await endorse(valid({ name: `Здружение ${i}` }));
      expect(response.status).toBe(200);
    }
    const limited = await endorse(valid({ name: "Здружение 6" }));

    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ ok: false, error: "allies.form.rateLimited" });
    expect(setResponseHeaders).toHaveBeenCalledWith({ "Retry-After": "3600" });
    expect(await rows()).toHaveLength(5);
  });

  it("counts a failed validation too, and keys on the client, not on the content", async () => {
    for (let i = 0; i < 5; i += 1) expect((await endorse(valid({ name: "x" }))).status).toBe(400);
    expect((await endorse(valid())).status).toBe(429);
    // Another client has its own window.
    const other = await endorse(valid(), { "cf-connecting-ip": "203.0.113.7" });
    expect(other.status).toBe(200);
  });

  it("stores HMACs only, never the address or the IP", async () => {
    await endorse(valid(), { "cf-connecting-ip": "203.0.113.7" });
    const stored = JSON.stringify(await db.select().from(rateLimits));
    expect(stored).not.toContain("203.0.113.7");
    expect(stored).not.toContain("example.test");
  });

  it("does not share its window with the pledge form's", async () => {
    // The pledge form's key for this client and day, which the pledge route has used 9 times.
    const pledgeKey = await clientKey(post({}), depsWith().env.rateLimitSalt, "2026-12-01");
    for (let i = 0; i < 9; i += 1) await checkRateLimit(db, pledgeKey, 10, 3600, now);

    expect((await endorse(valid())).status).toBe(200);
  });
});

describe("POST /api/endorse: validation", () => {
  const bad: [string, Record<string, unknown>, string][] = [
    ["a missing name", { name: undefined }, "allies.form.nameInvalid"],
    ["a one-letter name", { name: "A" }, "allies.form.nameInvalid"],
    ["a blank name", { name: "   " }, "allies.form.nameInvalid"],
    ["a name that is not text", { name: 42 }, "allies.form.nameInvalid"],
    ["a 121-letter name", { name: "а".repeat(121) }, "allies.form.nameInvalid"],
    ["a 121-letter title", { title: "а".repeat(121) }, "allies.form.titleInvalid"],
    ["a title that is not text", { title: 5 }, "allies.form.titleInvalid"],
    ["a website without a scheme", { website: "primer.example" }, "allies.form.websiteInvalid"],
    ["a javascript: website", { website: "javascript:alert(1)" }, "allies.form.websiteInvalid"],
    ["an ftp website", { website: "ftp://primer.example" }, "allies.form.websiteInvalid"],
    [
      "a website with a password",
      { website: "https://a:b@primer.example" },
      "allies.form.websiteInvalid",
    ],
    ["a website that is not text", { website: {} }, "allies.form.websiteInvalid"],
    ["a 281-letter quote", { quote: "а".repeat(281) }, "allies.form.quoteInvalid"],
    ["a missing address", { contactEmail: undefined }, "allies.form.emailInvalid"],
    ["an address that is not one", { contactEmail: "nobody" }, "allies.form.emailInvalid"],
    ["an address with a space", { contactEmail: "a b@example.test" }, "allies.form.emailInvalid"],
    ["an address with a NUL", { contactEmail: "a\u0000@example.test" }, "allies.form.emailInvalid"],
    [
      "an address with a bidi override",
      { contactEmail: "a\u202E@example.test" },
      "allies.form.emailInvalid",
    ],
    [
      "an address with a zero-width space",
      { contactEmail: "a\u200B@example.test" },
      "allies.form.emailInvalid",
    ],
    ["no consent version", { publishConsentVersion: undefined }, "allies.form.consentInvalid"],
    ["an empty consent version", { publishConsentVersion: "" }, "allies.form.consentInvalid"],
    [
      "an old consent version",
      { publishConsentVersion: "2020-01-01" },
      "allies.form.consentInvalid",
    ],
    ["an unknown kind", { kind: "party" }, "allies.form.error"],
    ["no kind", { kind: undefined }, "allies.form.error"],
    ["an unknown language", { language: "de" }, "allies.form.error"],
    ["no language", { language: undefined }, "allies.form.error"],
  ];

  it.each(bad)(
    "answers 400 with the message's key for %s, and stores nothing",
    async (_name, patch, error) => {
      const response = await endorse(valid(patch));

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ ok: false, error });
      expect(await rows()).toHaveLength(0);
    },
  );

  it("accepts the limits themselves: 2 and 120 letters, 120 for a title, 280 for a quote", async () => {
    const response = await endorse(
      valid({ name: "ab", title: "а".repeat(120), quote: "а".repeat(280) }),
    );
    expect(response.status).toBe(200);
    expect((await endorse(valid({ name: "в".repeat(120) }))).status).toBe(200);
  });

  it("accepts an http website and an empty one", async () => {
    expect((await endorse(valid({ website: "http://primer.example" }))).status).toBe(200);
    expect((await endorse(valid({ website: "" }))).status).toBe(200);
  });

  it("does not echo what was sent", async () => {
    const response = await endorse(
      valid({ name: "Тајно Име", contactEmail: "tajna@example.test", title: "а".repeat(500) }),
    );
    const text = await response.text();

    expect(response.status).toBe(400);
    expect(text).not.toContain("Тајно");
    expect(text).not.toContain("tajna");
  });

  it("rejects a body that is not a JSON object, or is too long", async () => {
    for (const raw of ["not json", "[]", "null", "x".repeat(5000)]) {
      const response = await handleEndorse(post(null, {}, raw), depsWith());
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ ok: false, error: "allies.form.error" });
    }
    expect(await rows()).toHaveLength(0);
  });
});

describe("POST /api/endorse: a failure in the database", () => {
  // What drizzle throws: a message that includes the query's parameters, which are the person's.
  const leak = () =>
    new DrizzleQueryError(
      "insert into endorsements",
      ["Тајно Име", "tajna@example.test"],
      Object.assign(new Error("boom"), { code: "42P01" }),
    );
  // A database where the named method fails and everything else works: `insert` is the rate
  // limit's upsert, `execute` the endorsement's insert.
  const failingAt = (method: "insert" | "execute") =>
    new Proxy(db, {
      get: (target, property, receiver) =>
        property === method
          ? () => {
              throw leak();
            }
          : Reflect.get(target, property, receiver),
    });

  it.each(["insert", "execute"] as const)(
    "answers 500 with the generic message when `%s` fails, and logs the error's name only",
    async (method) => {
      const response = await endorse(
        valid({ name: "Тајно Име", contactEmail: "tajna@example.test" }),
        {},
        depsWith({}, () => failingAt(method)),
      );

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ ok: false, error: "allies.form.error" });
      const logged = JSON.stringify(consoleSpies.flatMap((spy) => spy.mock.calls));
      // The kind of failure and Postgres' error code are logged: neither is about a person.
      expect(logged).toContain("endorsement failed");
      expect(logged).toContain("42P01");
      expect(logged).not.toContain("Тајно");
      expect(logged).not.toContain("tajna");
      expect(logged).not.toContain("insert into");
    },
  );
});
