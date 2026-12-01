import { eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import {
  endorsements,
  mpPositions,
  mps,
  rateLimits,
  reviewAccounts,
  reviewSessions,
  roadmapItems,
  supporters,
} from "@/db/schema";
import { upsertSeed } from "@/features/roadmap/repository.server";
import { ROADMAP_SEED } from "@/features/roadmap/data/seed";
import { sha256 } from "@/lib/hash";
import { seedEndorsement, seedMp, seedReviewAccount, seedSupporter } from "@/test/fixtures";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { handleReview } from "../api.server";

const ORIGIN = "https://site.test";
const DAY_MS = 24 * 60 * 60 * 1000;

let db: AnyDb;
let close: () => Promise<void>;
let consoleSpies: jest.SpyInstance[];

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
  return new Request(`${ORIGIN}/api/review`, {
    method: "POST",
    headers: all,
    body: raw ?? JSON.stringify(body),
  });
};

const review = (
  body: unknown,
  headers: Record<string, string | null> = {},
  raw?: string,
): Promise<Response> => handleReview(db, post(body, headers, raw));

const withCookie = (token: string) => ({ cookie: `p2060_review=${token}` });

// The token out of a login response's Set-Cookie.
const tokenOf = (response: Response): string => {
  const cookie = must(response.headers.get("set-cookie"), "Set-Cookie");
  return must(/^p2060_review=([^;]+)/.exec(cookie)?.[1], "the token");
};

// A reviewer with a live session; returns the cookie header for the next calls.
async function signedIn(overrides: Parameters<typeof seedReviewAccount>[1] = {}) {
  const account = await seedReviewAccount(db, overrides);
  const response = await review({
    action: "login",
    email: account.email,
    password: account.password,
  });
  expect(response.status).toBe(200);
  return { account, cookie: withCookie(tokenOf(response)) };
}

const sessions = () => db.select().from(reviewSessions);

beforeAll(async () => {
  ({ db, close } = await testDb());
});
afterAll(async () => {
  await close();
});
beforeEach(async () => {
  await db.delete(reviewSessions);
  await db.delete(reviewAccounts);
  await db.delete(endorsements);
  await db.delete(mpPositions);
  await db.delete(mps);
  await db.delete(roadmapItems);
  await db.delete(supporters);
  await db.delete(rateLimits);
  consoleSpies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
    jest.spyOn(console, method).mockImplementation(() => undefined),
  );
});
afterEach(() => {
  for (const spy of consoleSpies) spy.mockRestore();
});

describe("POST /api/review: the origin comes first, for every action", () => {
  it("answers 403 without our header or from another site, login included, and writes nothing", async () => {
    const account = await seedReviewAccount(db);
    const login = { action: "login", email: account.email, password: account.password };
    for (const body of [login, { action: "logout" }]) {
      const response = await review(body, { "x-penzija-2060": null });
      expect(response.status).toBe(403);
    }
    for (const origin of ["https://evil.test", "http://site.test", `${ORIGIN}.evil.test`]) {
      for (const body of [
        login,
        { action: "logout" },
        { action: "setRoadmap", key: "a", status: "b" },
      ]) {
        const response = await review(body, { origin });
        expect(response.status).toBe(403);
        expect(await response.json()).toEqual({ ok: false, error: "origin" });
        expect(response.headers.get("set-cookie")).toBeNull();
      }
    }
    expect(await sessions()).toEqual([]);
    expect((await db.select().from(reviewAccounts))[0]?.failedAttempts).toBe(0);
  });
});

describe("POST /api/review: the body", () => {
  it("answers 400 for what is not an action, before anything else is asked", async () => {
    expect((await review(null, {}, "not json")).status).toBe(400);
    expect((await review(null, {}, "[1]")).status).toBe(400);
    expect((await review({ action: "deleteEverything" })).status).toBe(400);
    const bad = await review({ action: "decideEndorsement", id: 1, decision: "rejected" });
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({ ok: false, error: "body" });
  });

  it("answers 400 for a body far past anything a form sends", async () => {
    const response = await review({
      action: "login",
      email: "a@b.test",
      password: "x".repeat(40_000),
    });
    expect(response.status).toBe(400);
  });
});

describe("POST /api/review: login", () => {
  it("opens a session and sets the cookie: HttpOnly, SameSite=Lax, 30 days, Secure on https", async () => {
    const account = await seedReviewAccount(db, { name: "Уредник Еден" });

    const response = await review({
      action: "login",
      email: account.email,
      password: account.password,
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: true });
    const token = tokenOf(response);
    expect(response.headers.get("set-cookie")).toBe(
      `p2060_review=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000; Secure`,
    );
    const [session] = await sessions();
    expect(must(session).tokenHash).toBe(await sha256(token));
    expect(JSON.stringify(await sessions())).not.toContain(token);
  });

  it("leaves Secure off on plain http (a local run)", async () => {
    const account = await seedReviewAccount(db);
    const request = new Request("http://localhost:8081/api/review", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:8081",
        "x-penzija-2060": "1",
      },
      body: JSON.stringify({ action: "login", email: account.email, password: account.password }),
    });
    const response = await handleReview(db, request);
    expect(response.status).toBe(200);
    expect(must(response.headers.get("set-cookie"))).not.toMatch(/Secure/i);
  });

  it("answers every failure with the same 401 and no cookie: wrong password, unknown address, locked, disabled", async () => {
    const account = await seedReviewAccount(db);
    const disabled = await seedReviewAccount(db, { disabledAt: new Date("2026-12-01T00:00:00Z") });
    const locked = await seedReviewAccount(db, { lockedUntil: new Date(Date.now() + DAY_MS) });

    const failures = [
      { email: account.email, password: "wrong" },
      { email: "nobody@example.test", password: account.password },
      { email: disabled.email, password: disabled.password },
      { email: locked.email, password: locked.password },
    ];
    for (const failure of failures) {
      const response = await review({ action: "login", ...failure });
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ ok: false, error: "login" });
      expect(response.headers.get("set-cookie")).toBeNull();
    }
    expect(await sessions()).toEqual([]);
  });

  it("locks the account after five wrong passwords, and the right one is then refused", async () => {
    const account = await seedReviewAccount(db);
    for (let i = 0; i < 5; i += 1) {
      await review({ action: "login", email: account.email, password: "wrong" });
    }
    const response = await review({
      action: "login",
      email: account.email,
      password: account.password,
    });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ ok: false, error: "login" });
  });

  it("logs nothing: no address, no password, no token", async () => {
    const account = await seedReviewAccount(db);
    await review({ action: "login", email: account.email, password: "wrong" });
    await review({ action: "login", email: account.email, password: account.password });
    for (const spy of consoleSpies) expect(spy).not.toHaveBeenCalled();
  });
});

describe("POST /api/review: the session", () => {
  const setRoadmap = { action: "setRoadmap", key: "milestone-3", status: "current" };

  it("answers 401 without a cookie, with one that was never issued, and with a malformed one", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    for (const headers of [
      {},
      withCookie("x".repeat(43)),
      withCookie("short"),
      { cookie: "a=b" },
    ]) {
      const response = await review(setRoadmap, headers);
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ ok: false, error: "session" });
    }
    expect(
      must((await db.select().from(roadmapItems).where(eq(roadmapItems.key, "milestone-3")))[0])
        .status,
    ).toBe("next");
  });

  it("lets the cookie of a login set a roadmap status, and records nothing else", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    const { cookie } = await signedIn();

    const response = await review({ ...setRoadmap, date: "2026-12-03" }, cookie);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    const [item] = await db.select().from(roadmapItems).where(eq(roadmapItems.key, "milestone-3"));
    expect(must(item)).toMatchObject({ status: "current", date: "2026-12-03" });
  });

  it("records the reviewer's name on the item, as it records it on every other write", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    const { cookie } = await signedIn({ name: "Уредник Седум" });

    const response = await review(
      { action: "setRoadmap", key: "milestone-3", status: "done", date: "2026-12-03" },
      cookie,
    );

    expect(response.status).toBe(200);
    const [item] = await db.select().from(roadmapItems).where(eq(roadmapItems.key, "milestone-3"));
    expect(must(item)).toMatchObject({ status: "done", updatedBy: "Уредник Седум" });
    // Another item, untouched, still has nobody.
    const [other] = await db.select().from(roadmapItems).where(eq(roadmapItems.key, "milestone-4"));
    expect(must(other).updatedBy).toBeNull();
  });

  it("stops working after logout: the row is gone, the cookie is cleared, the old one answers 401", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    const { cookie } = await signedIn();
    expect((await review(setRoadmap, cookie)).status).toBe(200);

    const out = await review({ action: "logout" }, cookie);

    expect(out.status).toBe(200);
    expect(await out.json()).toEqual({ ok: true });
    expect(out.headers.get("set-cookie")).toBe(
      "p2060_review=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure",
    );
    expect(await sessions()).toEqual([]);
    const again = await review(setRoadmap, cookie);
    expect(again.status).toBe(401);
    expect(await again.json()).toEqual({ ok: false, error: "session" });
  });

  it("answers logout without a session with a cleared cookie and no failure", async () => {
    const response = await review({ action: "logout" });
    expect(response.status).toBe(200);
    expect(must(response.headers.get("set-cookie"))).toMatch(/Max-Age=0/);
  });

  it("answers 401 for an expired session", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    const { cookie } = await signedIn();
    await db.update(reviewSessions).set({ expiresAt: new Date(Date.now() - 1000) });

    const response = await review(setRoadmap, cookie);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ ok: false, error: "session" });
  });

  it("answers 401 once the account is disabled, with the session row still there", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    const { account, cookie } = await signedIn();
    await db
      .update(reviewAccounts)
      .set({ disabledAt: new Date() })
      .where(eq(reviewAccounts.id, account.id));
    expect((await review(setRoadmap, cookie)).status).toBe(401);
  });
});

describe("POST /api/review: what a reviewer does is recorded under their name", () => {
  it("approves an endorsement with the way it was checked, as the reviewer", async () => {
    const { cookie } = await signedIn({ name: "Уредник Три" });
    const pending = await seedEndorsement(db);

    const response = await review(
      {
        action: "decideEndorsement",
        id: pending.id,
        decision: "approved",
        verifiedHow: "official email 2026-12-03",
      },
      cookie,
    );

    expect(response.status).toBe(200);
    const [row] = await db.select().from(endorsements).where(eq(endorsements.id, pending.id));
    expect(must(row)).toMatchObject({
      status: "approved",
      verifiedHow: "official email 2026-12-03",
      verifiedBy: "Уредник Три",
    });
  });

  it("rejects an endorsement with a reason, as the reviewer, and keeps no address", async () => {
    const { cookie } = await signedIn({ name: "Уредник Четири" });
    const pending = await seedEndorsement(db, { quote: "Цитат", title: "Сектор" });

    const response = await review(
      { action: "decideEndorsement", id: pending.id, decision: "rejected", reason: "duplicate" },
      cookie,
    );

    expect(response.status).toBe(200);
    const [row] = await db.select().from(endorsements).where(eq(endorsements.id, pending.id));
    expect(must(row)).toMatchObject({
      status: "rejected",
      reason: "duplicate",
      verifiedBy: "Уредник Четири",
      contactEmail: null,
      quote: null,
      title: null,
    });
  });

  it("records an MP's position and a letter, as the reviewer", async () => {
    const { cookie } = await signedIn({ name: "Уредник Пет" });
    const answered = await seedMp(db);
    const silent = await seedMp(db);

    const position = await review(
      {
        action: "setMpPosition",
        mpId: answered.id,
        position: "for",
        date: "2026-12-03",
        sourceUrl: "https://primer.example/izjava",
      },
      cookie,
    );
    const letter = await review(
      { action: "recordLetter", mpIds: [answered.id, silent.id], date: "2026-12-04" },
      cookie,
    );

    expect(position.status).toBe(200);
    expect(letter.status).toBe(200);
    // The answered member gets no letter row; the silent one does.
    expect(await letter.json()).toEqual({ ok: true, recorded: 1 });
    const rows = await db.select().from(mpPositions);
    expect(rows.map((row) => [row.mpId, row.position, row.recordedBy])).toEqual([
      [answered.id, "for", "Уредник Пет"],
      [silent.id, "no_reply", "Уредник Пет"],
    ]);
  });

  it("takes a letter to every member of the Assembly in one request", async () => {
    const { cookie } = await signedIn();
    const ids = Array.from(
      { length: 120 },
      (_, index) => `${String(index).padStart(8, "0")}-6299-4f8e-bc99-daa48cb23a23`,
    );
    await db.insert(mps).values(ids.map((id) => ({ id, name: `Име ${id}`, party: "Партија А" })));

    const response = await review(
      { action: "recordLetter", mpIds: ids, date: "2026-12-04" },
      cookie,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, recorded: 120 });
  });
});

describe("POST /api/review: a broken rule is a 400 with its code, and nothing is written", () => {
  it.each([
    [
      "approving with no way it was checked",
      { decision: "approved", verifiedHow: "  " },
      "verified_how_required",
    ],
    [
      "an id that does not exist",
      { id: 9999, decision: "approved", verifiedHow: "x" },
      "not_found",
    ],
  ])("%s", async (_name, extra, code) => {
    const { cookie } = await signedIn();
    const pending = await seedEndorsement(db);
    const response = await review(
      { action: "decideEndorsement", id: pending.id, ...extra },
      cookie,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, error: code });
    expect(must((await db.select().from(endorsements))[0]).status).toBe("pending");
  });

  it("answers already_decided for a row someone else has decided", async () => {
    const { cookie } = await signedIn();
    const decided = await seedEndorsement(db, { status: "approved" });
    const response = await review(
      { action: "decideEndorsement", id: decided.id, decision: "approved", verifiedHow: "x" },
      cookie,
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, error: "already_decided" });
  });

  it("answers the code of the roadmap and MP rules: status_invalid, source_required, member_unknown", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    const { cookie } = await signedIn();
    const mp = await seedMp(db);

    const status = await review(
      { action: "setRoadmap", key: "milestone-3", status: "partial" },
      cookie,
    );
    const source = await review(
      { action: "setMpPosition", mpId: mp.id, position: "for", date: "2026-12-03" },
      cookie,
    );
    const member = await review(
      { action: "setMpPosition", mpId: "nobody", position: "no_reply" },
      cookie,
    );

    expect(await status.json()).toEqual({ ok: false, error: "status_invalid" });
    expect(await source.json()).toEqual({ ok: false, error: "source_required" });
    expect(await member.json()).toEqual({ ok: false, error: "member_unknown" });
    expect([status.status, source.status, member.status]).toEqual([400, 400, 400]);
    expect(await db.select().from(mpPositions)).toEqual([]);
  });
});

describe("POST /api/review: an unexpected failure", () => {
  it("answers 500 { error: 'error' } and logs the error's name and SQLSTATE, never what was sent", async () => {
    const { cookie } = await signedIn();
    const pending = await seedEndorsement(db, { contactEmail: "tajna-adresa@example.test" });
    jest.spyOn(db, "update").mockImplementationOnce(() => {
      throw Object.assign(new TypeError("boom: tajna-adresa@example.test"), { code: "08006" });
    });

    const response = await review(
      { action: "decideEndorsement", id: pending.id, decision: "approved", verifiedHow: "x" },
      cookie,
    );

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ ok: false, error: "error" });
    const logged = consoleSpies
      .flatMap((spy) => spy.mock.calls)
      .flat()
      .join(" ");
    expect(logged).toContain("TypeError 08006");
    expect(logged).not.toContain("tajna-adresa");
    jest.restoreAllMocks();
  });
});

describe("POST /api/review: the retention runs only once somebody has authenticated", () => {
  // Everything past its keeping time, put there by a reviewer's account; the rows a retention run
  // would delete.
  async function seedDue() {
    const account = await seedReviewAccount(db);
    await db.insert(reviewSessions).values({
      accountId: account.id,
      tokenHash: "expired",
      expiresAt: new Date(Date.now() - 1000),
    });
    await seedSupporter(db, { confirmExpiresAt: new Date(Date.now() - DAY_MS) });
    await db
      .insert(rateLimits)
      .values({ key: "old", count: 3, resetAt: new Date(Date.now() - 1000) });
    const stale = await seedEndorsement(db, { createdAt: new Date(Date.now() - 31 * DAY_MS) });
    const recent = await seedEndorsement(db, { createdAt: new Date(Date.now() - 29 * DAY_MS) });
    return { account, stale, recent };
  }
  const dueRows = async () => ({
    expiredSessions: (await sessions()).filter((row) => row.tokenHash === "expired").length,
    pledges: (await db.select().from(supporters)).length,
    limits: (await db.select().from(rateLimits)).length,
    endorsements: (await db.select().from(endorsements)).map((row) => row.id),
  });

  it("does nothing for a call that has proved nothing: another origin, a bad body, a failed login, no session, a logout", async () => {
    const { account, stale, recent } = await seedDue();
    const untouched = await dueRows();
    expect(untouched).toEqual({
      expiredSessions: 1,
      pledges: 1,
      limits: 1,
      endorsements: [stale.id, recent.id],
    });

    const calls: Response[] = [
      await review({ action: "logout" }, { origin: "https://evil.test" }),
      await review(null, {}, "nope"),
      await review({ action: "deleteEverything" }),
      await review({ action: "login", email: account.email, password: "wrong" }),
      await review({ action: "login", email: "nobody@example.test", password: "x" }),
      await review({ action: "setRoadmap", key: "milestone-3", status: "current" }),
      await review(
        { action: "setRoadmap", key: "milestone-3", status: "current" },
        withCookie("x".repeat(43)),
      ),
      await review({ action: "logout" }),
    ];

    expect(calls.map((response) => response.status)).toEqual([
      403, 400, 400, 401, 401, 401, 401, 200,
    ]);
    expect(await dueRows()).toEqual(untouched);
  });

  it("runs after a login that succeeded: sessions, pending pledges, rate limits, undecided endorsements of 30 days", async () => {
    const { account, stale, recent } = await seedDue();

    const response = await review({
      action: "login",
      email: account.email,
      password: account.password,
    });

    expect(response.status).toBe(200);
    expect(await dueRows()).toEqual({
      expiredSessions: 0,
      pledges: 0,
      limits: 0,
      endorsements: [recent.id],
    });
    expect(stale.id).not.toBe(recent.id);
    // The session the login opened is not one of them.
    expect((await sessions()).map((row) => row.tokenHash)).toHaveLength(1);
  });

  it("runs on a call with a valid session, before the action", async () => {
    await upsertSeed(db, ROADMAP_SEED);
    const { cookie } = await signedIn();
    const { recent } = await seedDue();
    expect((await dueRows()).pledges).toBe(1);

    const response = await review(
      { action: "setRoadmap", key: "milestone-3", status: "current" },
      cookie,
    );

    expect(response.status).toBe(200);
    expect(await dueRows()).toEqual({
      expiredSessions: 0,
      pledges: 0,
      limits: 0,
      endorsements: [recent.id],
    });
  });

  it("does not run for a logout, which proves nothing even with a cookie", async () => {
    const { cookie } = await signedIn();
    await seedDue();

    expect((await review({ action: "logout" }, cookie)).status).toBe(200);

    expect((await dueRows()).pledges).toBe(1);
  });
});
