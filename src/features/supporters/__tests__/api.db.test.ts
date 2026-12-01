import { DrizzleQueryError } from "drizzle-orm";
import { setResponseHeaders, StatusError } from "expo-server";

import type { AnyDb } from "@/db/atomic.server";
import { rateLimits, supporters } from "@/db/schema";
import { serverEnv, type ServerEnv } from "@/lib/env.server";
import { sha256 } from "@/lib/hash";
import { seedSupporter, supporterRowCount } from "@/test/fixtures";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { handleConfirm, handlePledge, handleUnsubscribe, type ApiDeps } from "../api.server";
import { supporterByManageToken } from "../repository.server";

jest.mock("expo-server", () => ({
  ...jest.requireActual("expo-server"),
  setResponseHeaders: jest.fn(),
}));

const ORIGIN = "https://site.test";
const now = new Date("2026-12-01T10:00:00.000Z");
const DAY_MS = 86400e3;

type Sent = { to: string; subject: string; html: string; text: string };

let db: AnyDb;
let close: () => Promise<void>;
let sent: Sent[];
// The promises of the tasks the handler handed to `background`, which production defers.
let tasks: Promise<void>[];
let dbCalls: number;
let consoleError: jest.SpyInstance;
let at: Date;

const depsWith = (env: Partial<ServerEnv> = {}, send?: ApiDeps["send"]): ApiDeps => ({
  // The test environment has no DATABASE_URL, which `serverEnv()` reads as sample mode.
  env: { ...serverEnv(), sampleMode: false, ...env },
  db: () => {
    dbCalls += 1;
    return db;
  },
  now: () => at,
  send: send ?? (async (email) => void sent.push(email)),
  background: (task) => void tasks.push(task()),
  siteOrigin: () => ORIGIN,
});

const post = (path: string, body: unknown, headers: Record<string, string | null> = {}) => {
  const all: Record<string, string> = {
    "content-type": "application/json",
    origin: ORIGIN,
    "x-penzija-2060": "1",
  };
  for (const [name, value] of Object.entries(headers)) {
    if (value === null) delete all[name];
    else all[name] = value;
  }
  return new Request(`${ORIGIN}${path}`, {
    method: "POST",
    headers: all,
    body: JSON.stringify(body),
  });
};

// Lets the deferred sends finish, as the runtime does after the response.
const settled = () => Promise.all(tasks.splice(0));

const pledgeRequest = (
  body: Record<string, unknown>,
  headers: Record<string, string | null> = {},
) => post("/api/pledge", { language: "mk", source: "/", website: "", ...body }, headers);

const pledge = async (
  body: Record<string, unknown>,
  headers: Record<string, string | null> = {},
  deps = depsWith(),
) => {
  const response = await handlePledge(pledgeRequest(body, headers), deps);
  await settled();
  return response;
};

// The token inside the link of the last email sent.
const lastLink = () => {
  const text = must(sent.at(-1), "an email").text;
  const link = must(text.match(/https?:\/\/\S+/), "a link in the email")[0];
  return new URL(link);
};

beforeEach(async () => {
  ({ db, close } = await testDb());
  sent = [];
  tasks = [];
  dbCalls = 0;
  at = now;
  jest.mocked(setResponseHeaders).mockClear();
  consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(async () => {
  consoleError.mockRestore();
  await close();
});

describe("every write route checks the origin first", () => {
  const routes = [
    ["pledge", (request: Request) => handlePledge(request, depsWith()), { email: "a@example.com" }],
    ["potvrdi", (request: Request) => handleConfirm(request, depsWith()), { t: "00".repeat(32) }],
    [
      "odjavi",
      (request: Request) => handleUnsubscribe(request, depsWith()),
      { m: "00".repeat(32) },
    ],
  ] as const;

  test.each(routes)(
    "%s answers 403 without our header or from another site, and touches nothing",
    async (name, handle, body) => {
      const path = `/api/${name}`;
      expect((await handle(post(path, body, { "x-penzija-2060": null }))).status).toBe(403);
      for (const origin of ["https://evil.test", "http://site.test", `${ORIGIN}.evil.test`]) {
        const response = await handle(post(path, body, { origin }));
        expect(response.status).toBe(403);
      }
      expect(dbCalls).toBe(0);
      expect(sent).toHaveLength(0);
      expect(await supporterRowCount(db)).toBe(0);
    },
  );
});

describe("POST /api/pledge", () => {
  test("stores a pending pledge and sends one email whose link carries the token", async () => {
    const response = await pledge({ email: " Person@Example.COM " });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body).toMatchObject({ ok: true });
    expect(typeof body.message).toBe("string");

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: "person@example.com" });
    const link = lastLink();
    expect(`${link.origin}${link.pathname}`).toBe(`${ORIGIN}/potvrdi`);
    const token = must(link.searchParams.get("t"));
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    const [row] = await db.select().from(supporters);
    expect(row).toMatchObject({
      status: "pending",
      number: null,
      confirmTokenHash: await sha256(token),
    });
    // The token is in the email only: not in the response, not in the table.
    expect(JSON.stringify(body)).not.toContain(token);
    expect(JSON.stringify(row)).not.toContain(token);
  });

  test("an English pledge gets an English email and an /en link", async () => {
    await pledge({ email: "a@example.com", language: "en", source: "/en/presmetaj?vozrast=45#x" });
    expect(lastLink().pathname).toBe("/en/potvrdi");
    expect(must(sent[0]).subject).toContain("Confirm your pledge");
    const [row] = await db.select().from(supporters);
    // The page is stored in Macedonian form, without its query or hash.
    expect(row).toMatchObject({ language: "en", source: "/presmetaj" });
  });

  test("the answer is the same for a new, a repeated and an already confirmed address", async () => {
    const created = await pledge({ email: "a@example.com" });
    const resent = await pledge({ email: "a@example.com" });
    const token = must(lastLink().searchParams.get("t"));
    await handleConfirm(post("/api/potvrdi", { t: token }), depsWith());
    const already = await pledge({ email: "A@example.com" });

    expect(sent).toHaveLength(2);
    for (const response of [resent, already]) {
      expect(response.status).toBe(created.status);
      expect(await response.clone().json()).toEqual(await created.clone().json());
    }
  });

  test("and the same when the sender rejects every email: no 502, no other body", async () => {
    const working = await pledge({ email: "ok@example.com" });
    const expected = { status: working.status, body: await working.clone().json() };

    // A sender that records the email and then fails, so the confirm link is still readable.
    const rejecting = depsWith({}, async (email) => {
      sent.push(email);
      throw Object.assign(new Error("Resend rejected the email"), { name: "validation_error" });
    });
    const created = await pledge({ email: "down@example.com" }, {}, rejecting);
    const resent = await pledge({ email: "down@example.com" }, {}, rejecting);
    const token = must(lastLink().searchParams.get("t"));
    await handleConfirm(post("/api/potvrdi", { t: token }), depsWith());
    const already = await pledge({ email: "down@example.com" }, {}, rejecting);

    for (const response of [created, resent, already]) {
      expect(response.status).toBe(expected.status);
      expect(await response.clone().json()).toEqual(expected.body);
    }
    // The failures are logged by name only: no address, no link, no token, no provider message.
    const logged = JSON.stringify(consoleError.mock.calls);
    expect(logged).toContain("validation_error");
    expect(logged).not.toContain("down@example.com");
    expect(logged).not.toContain("example.com");
    expect(logged).not.toMatch(/[0-9a-f]{64}/);
    expect(logged).not.toContain("potvrdi");
  });

  test("the answer does not wait for the send, which runs after it", async () => {
    // A sender that never finishes: if the handler awaited it, this would hang.
    const hanging = depsWith({}, () => new Promise<void>(() => undefined));
    const response = await handlePledge(pledgeRequest({ email: "a@example.com" }), hanging);
    expect(response.status).toBe(200);
    expect(sent).toHaveLength(0);
    expect(await supporterRowCount(db)).toBe(1);
  });

  test("the send is handed to `background` only for a created or resent pledge", async () => {
    await pledge({ email: "a@example.com" });
    const queued: Promise<void>[] = [];
    const counting = {
      ...depsWith(),
      background: (task: () => Promise<void>) => void queued.push(task()),
    };
    await handlePledge(pledgeRequest({ email: "a@example.com" }), counting);
    expect(queued).toHaveLength(1);
    const token = must(lastLink().searchParams.get("t"));
    await Promise.all(queued);
    await handleConfirm(post("/api/potvrdi", { t: token }), depsWith());
    queued.length = 0;
    await handlePledge(pledgeRequest({ email: "a@example.com" }), counting);
    expect(queued).toHaveLength(0);
    await handlePledge(pledgeRequest({ email: "bot@example.com", website: "spam" }), counting);
    expect(queued).toHaveLength(0);
  });

  test("a filled honeypot gets the normal answer and stores and sends nothing", async () => {
    const normal = await pledge({ email: "a@example.com" });
    const trapped = await pledge({ email: "b@example.com", website: "https://spam.test" });
    expect(trapped.status).toBe(200);
    expect(await trapped.json()).toEqual(await normal.json());
    expect(sent).toHaveLength(1);
    expect(await supporterRowCount(db)).toBe(1);
  });

  test.each([
    {},
    { email: "" },
    { email: "nobody" },
    { email: "a@b" },
    { email: 42 },
    { email: "a b@example.com" },
  ])("rejects %j as not an email", async (body) => {
    const response = await pledge(body);
    expect(response.status).toBe(400);
    expect(await supporterRowCount(db)).toBe(0);
    expect(sent).toHaveLength(0);
  });

  test("rejects a body that is not a JSON object", async () => {
    for (const raw of ["not json", "[]", "null", "x".repeat(5000)]) {
      const request = new Request(`${ORIGIN}/api/pledge`, {
        method: "POST",
        headers: { origin: ORIGIN, "content-type": "application/json", "x-penzija-2060": "1" },
        body: raw,
      });
      expect((await handlePledge(request, depsWith())).status).toBe(400);
    }
  });

  test("three pledges for one address a day; the fourth is 429 with Retry-After", async () => {
    for (let n = 0; n < 3; n += 1)
      expect((await pledge({ email: "a@example.com" })).status).toBe(200);
    const fourth = await pledge({ email: "A@example.com" });
    expect(fourth.status).toBe(429);
    expect(setResponseHeaders).toHaveBeenCalledWith({ "Retry-After": String(DAY_MS / 1000) });
    expect(sent).toHaveLength(3);
    // Another address is not affected.
    expect((await pledge({ email: "b@example.com" })).status).toBe(200);
  });

  test("sixty pledges an hour from one client; the sixty-first is 429, a new hour is allowed", async () => {
    const ip = { "cf-connecting-ip": "203.0.113.7" };
    for (let n = 0; n < 60; n += 1) {
      expect((await pledge({ email: `p${n}@example.com` }, ip)).status).toBe(200);
    }
    const sixtyFirst = await pledge({ email: "p60@example.com" }, ip);
    expect(sixtyFirst.status).toBe(429);
    expect(setResponseHeaders).toHaveBeenCalledWith({ "Retry-After": "3600" });
    // Another client, and the same client an hour later.
    expect(
      (await pledge({ email: "q@example.com" }, { "cf-connecting-ip": "203.0.113.8" })).status,
    ).toBe(200);
    at = new Date(now.getTime() + 3601e3);
    expect((await pledge({ email: "p60@example.com" }, ip)).status).toBe(200);
  });

  test("the rate limit stores HMACs, never the address or the IP", async () => {
    await pledge({ email: "a@example.com" }, { "cf-connecting-ip": "203.0.113.7" });
    const rows = await db.select().from(rateLimits);
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.key).toMatch(/^[0-9a-f]{64}$/);
      expect(row.key).not.toBe(await sha256("a@example.com"));
    }
  });

  test("a failed send is retried by pledging again, which sends a new link", async () => {
    const failing = depsWith({}, async () => {
      throw Object.assign(new Error("Resend rejected the email"), { name: "validation_error" });
    });
    expect((await pledge({ email: "retry@example.com" }, {}, failing)).status).toBe(200);
    expect(sent).toHaveLength(0);
    expect((await pledge({ email: "retry@example.com" })).status).toBe(200);
    expect(sent).toHaveLength(1);
    const [row] = await db.select().from(supporters);
    expect(row).toMatchObject({ status: "pending" });
  });

  test("fails closed: sample mode answers 503 and stores nothing", async () => {
    const response = await pledge({ email: "a@example.com" }, {}, depsWith({ sampleMode: true }));
    expect(response.status).toBe(503);
    expect(sent).toHaveLength(0);
    expect(await supporterRowCount(db)).toBe(0);
  });

  test("fails closed: production without an email key throws a 503 before storing anything", async () => {
    const production = depsWith({ production: true, resendApiKey: undefined, sampleMode: false });
    await expect(pledge({ email: "a@example.com" }, {}, production)).rejects.toMatchObject({
      status: 503,
    });
    await expect(pledge({ email: "a@example.com" }, {}, production)).rejects.toBeInstanceOf(
      StatusError,
    );
    expect(await supporterRowCount(db)).toBe(0);
    // With a key and a sender it works.
    const configured = depsWith({
      production: true,
      resendApiKey: "re_test",
      emailFrom: "Пензија 2060 <prijavi@example.test>",
      sampleMode: false,
    });
    expect((await pledge({ email: "a@example.com" }, {}, configured)).status).toBe(200);
  });
});

describe("the whole flow", () => {
  test("pledge → confirm button → welcome → delete", async () => {
    await pledge({ email: "a@example.com" });
    const token = must(lastLink().searchParams.get("t"));

    // Opening the link is a GET of the page; only this POST confirms.
    expect(await supporterRowCount(db)).toBe(1);
    const confirmed = await handleConfirm(post("/api/potvrdi", { t: token }), depsWith());
    expect(confirmed.status).toBe(200);
    const { ok, redirect } = await confirmed.json();
    expect(ok).toBe(true);
    const welcome = new URL(redirect, ORIGIN);
    expect(welcome.pathname).toBe("/dobredojde");
    const manageToken = must(welcome.searchParams.get("m"));
    expect(await supporterByManageToken(db, manageToken)).toMatchObject({ number: 1 });

    // The same link again: still number 1, a fresh manage token, the old one is dead.
    const again = await (
      await handleConfirm(post("/api/potvrdi", { t: token }), depsWith())
    ).json();
    const manageAgain = must(new URL(again.redirect, ORIGIN).searchParams.get("m"));
    expect(manageAgain).not.toBe(manageToken);
    expect(await supporterByManageToken(db, manageToken)).toBeNull();
    expect(await supporterByManageToken(db, manageAgain)).toMatchObject({ number: 1 });

    // Deleting: the old token cannot, the current one can, once.
    const stale = await handleUnsubscribe(post("/api/odjavi", { m: manageToken }), depsWith());
    expect(await stale.json()).toEqual({ ok: false, reason: "invalid" });
    sent = [];
    const deleted = await handleUnsubscribe(post("/api/odjavi", { m: manageAgain }), depsWith());
    expect(await deleted.json()).toEqual({ ok: true });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: "a@example.com" });
    expect(must(sent[0]).subject).toContain("избришано");
    const [row] = await db.select().from(supporters);
    expect(row).toMatchObject({
      email: null,
      emailHmac: null,
      manageTokenHash: null,
      status: "deleted",
      number: 1,
    });
    const second = await handleUnsubscribe(post("/api/odjavi", { m: manageAgain }), depsWith());
    expect(await second.json()).toEqual({ ok: false, reason: "invalid" });
    expect(sent).toHaveLength(1);
  });

  test("an English pledge is sent to the English welcome page", async () => {
    await pledge({ email: "a@example.com", language: "en" });
    const token = must(lastLink().searchParams.get("t"));
    const { redirect } = await (
      await handleConfirm(post("/api/potvrdi", { t: token }), depsWith())
    ).json();
    expect(redirect).toMatch(/^\/en\/dobredojde\?m=[0-9a-f]{64}$/);
  });

  test("confirming reports an unknown, malformed and expired token, and never confirms", async () => {
    await pledge({ email: "a@example.com" });
    const token = must(lastLink().searchParams.get("t"));
    for (const t of ["00".repeat(32), "short", "", 7, null]) {
      const response = await handleConfirm(post("/api/potvrdi", { t }), depsWith());
      expect(await response.json()).toEqual({ ok: false, reason: "invalid" });
    }
    at = new Date(now.getTime() + 8 * DAY_MS);
    const expired = await handleConfirm(post("/api/potvrdi", { t: token }), depsWith());
    expect(await expired.json()).toEqual({ ok: false, reason: "expired" });
    const [row] = await db.select().from(supporters);
    expect(row).toMatchObject({ status: "pending", number: null });
  });

  test("a failed deletion email never undoes the deletion", async () => {
    await pledge({ email: "a@example.com" });
    const token = must(lastLink().searchParams.get("t"));
    const { redirect } = await (
      await handleConfirm(post("/api/potvrdi", { t: token }), depsWith())
    ).json();
    const manageToken = must(new URL(redirect, ORIGIN).searchParams.get("m"));
    const failing = depsWith({}, async () => {
      throw new StatusError(503);
    });
    const response = await handleUnsubscribe(post("/api/odjavi", { m: manageToken }), failing);
    expect(await response.json()).toEqual({ ok: true });
    const [row] = await db.select().from(supporters);
    expect(row).toMatchObject({ status: "deleted", email: null });
  });

  test("a pending pledge's token cannot delete anything, and the routes ignore other people's rows", async () => {
    const other = await seedSupporter(db, {
      status: "confirmed",
      number: 5,
      manageTokenHash: await sha256("known"),
    });
    await pledge({ email: "a@example.com" });
    const token = must(lastLink().searchParams.get("t"));
    const response = await handleUnsubscribe(post("/api/odjavi", { m: token }), depsWith());
    expect(await response.json()).toEqual({ ok: false, reason: "invalid" });
    expect(await supporterRowCount(db)).toBe(2);
    expect(other.status).toBe("confirmed");
  });
});

describe("a language that is not ours", () => {
  test.each(["constructor", "__proto__", "toString", "de", "", 7, null, ["en"]])(
    "%j is a 400 before the honeypot, the limiter or the database are touched",
    async (language) => {
      const response = await pledge({ email: "a@example.com", language });
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ ok: false, problem: "language" });
      expect(await supporterRowCount(db)).toBe(0);
      expect(await db.select().from(rateLimits)).toHaveLength(0);
      expect(sent).toHaveLength(0);
    },
  );

  test("also for a bot that filled the honeypot: nothing about the answer depends on the trap", async () => {
    const response = await pledge({
      email: "a@example.com",
      language: "constructor",
      website: "x",
    });
    expect(response.status).toBe(400);
  });

  test("a language that is missing is Macedonian, as before", async () => {
    const response = await pledge({ email: "a@example.com", language: undefined });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true });
    const [row] = await db.select().from(supporters);
    expect(row).toMatchObject({ language: "mk" });
  });
});

describe("an unexpected failure in the database", () => {
  // What drizzle throws: its message includes the query's bound parameters.
  const leak = (params: unknown[]) =>
    new DrizzleQueryError(
      "insert into supporters",
      params,
      Object.assign(new Error("boom"), { code: "42P01" }),
    );
  // A database where `method` fails (for `table` only, when one is given) and all else works.
  const failing = (method: "insert" | "update" | "select", params: unknown[], table?: unknown) =>
    new Proxy(db, {
      get(target, property, receiver) {
        if (property !== method) return Reflect.get(target, property, receiver);
        return (...args: unknown[]) => {
          if (table !== undefined && args[0] !== table) {
            return Reflect.apply(target[method] as (...rest: unknown[]) => unknown, target, args);
          }
          throw leak(params);
        };
      },
    });
  const logged = () => JSON.stringify(consoleError.mock.calls);

  test("a pledge whose insert fails is a 500 that stores and sends nothing, and logs no address", async () => {
    const email = "leaky@example.test";
    const broken: ApiDeps = { ...depsWith(), db: () => failing("insert", [email], supporters) };

    const response = await pledge({ email }, {}, broken);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ ok: false, problem: "error" });
    expect(sent).toHaveLength(0);
    expect(await supporterRowCount(db)).toBe(0);
    // The limiter ran on the real database: it was the pledge insert that failed.
    expect(await db.select().from(rateLimits)).toHaveLength(2);
    // The kind of failure and Postgres' error code, nothing else.
    expect(logged()).toContain("pledge failed");
    expect(logged()).toContain("42P01");
    for (const secret of ["leaky", "example.test", "insert into", "Failed query", "params"]) {
      expect(logged()).not.toContain(secret);
    }
  });

  test("a failure in the limiter is the same 500, and logs nothing about the address either", async () => {
    const email = "leaky@example.test";
    const broken: ApiDeps = { ...depsWith(), db: () => failing("insert", [email]) };

    const response = await pledge({ email }, {}, broken);

    expect(response.status).toBe(500);
    expect(logged()).not.toContain("leaky");
  });

  test("confirming is a 500, not an invalid link, and logs no token", async () => {
    const token = "ab".repeat(32);
    const broken: ApiDeps = { ...depsWith(), db: () => failing("update", [token, "hash"]) };

    const response = await handleConfirm(post("/api/potvrdi", { t: token }), broken);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ ok: false, problem: "error" });
    expect(logged()).toContain("confirmation failed");
    expect(logged()).not.toContain("abab");
    expect(logged()).not.toContain("hash");
  });

  test("deleting is a 500, not a refusal, and logs no token", async () => {
    const token = "cd".repeat(32);
    const broken: ApiDeps = { ...depsWith(), db: () => failing("select", [token]) };

    const response = await handleUnsubscribe(post("/api/odjavi", { m: token }), broken);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ ok: false, problem: "error" });
    expect(logged()).toContain("deletion failed");
    expect(logged()).not.toContain("cdcd");
    expect(sent).toHaveLength(0);
  });

  test("a 503 from `requireDb` still reaches the runtime as a 503", async () => {
    const closed: ApiDeps = {
      ...depsWith(),
      db: () => {
        throw new StatusError(503);
      },
    };
    await expect(
      handlePledge(pledgeRequest({ email: "a@example.com" }), closed),
    ).rejects.toMatchObject({
      status: 503,
    });
  });
});
