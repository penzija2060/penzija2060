import { eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { reviewAccounts, reviewSessions } from "@/db/schema";
import { sha256 } from "@/lib/hash";
import { seedReviewAccount } from "@/test/fixtures";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import {
  clearedCookie,
  deleteExpiredSessions,
  login,
  logout,
  reviewerFromRequest,
  sessionCookie,
} from "../session.server";
import { ITERATIONS, verifyPassword } from "../utils/password";

// The refusals that have no hash to check against use a dummy; a spy on the checker shows which.
jest.mock("../utils/password", () => {
  const actual = jest.requireActual("../utils/password");
  return { ...actual, verifyPassword: jest.fn(actual.verifyPassword) };
});

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const now = new Date("2026-12-03T10:00:00.000Z");
const at = (minutes: number) => new Date(now.getTime() + minutes * MINUTE_MS);

let db: AnyDb;
let close: () => Promise<void>;

// One database for the file (starting PGlite costs more than the tests do), emptied before each.
beforeAll(async () => {
  ({ db, close } = await testDb());
});
afterAll(async () => {
  await close();
});
beforeEach(async () => {
  await db.delete(reviewSessions);
  await db.delete(reviewAccounts);
});

const requestWith = (token: string) =>
  new Request("https://site.test/pregled", { headers: { cookie: `p2060_review=${token}` } });

const accountRow = async (id: number) =>
  must((await db.select().from(reviewAccounts).where(eq(reviewAccounts.id, id)))[0], "account");

const sessions = () => db.select().from(reviewSessions);

describe("login", () => {
  it("signs a reviewer in with the right password and stores only the hash of the token", async () => {
    const account = await seedReviewAccount(db, { name: "Уредник Еден" });

    const result = await login(db, account.email, account.password, now);

    if (!result.ok) throw new Error("the login failed");
    // 32 random bytes as base64url: 43 characters, nothing a cookie or a URL needs escaped.
    expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const [session] = await sessions();
    expect(must(session)).toMatchObject({
      accountId: account.id,
      tokenHash: await sha256(result.token),
    });
    expect(must(session).expiresAt.getTime()).toBe(now.getTime() + 30 * DAY_MS);
    expect(JSON.stringify(await sessions())).not.toContain(result.token);
    expect(await reviewerFromRequest(db, requestWith(result.token), at(1))).toEqual({
      id: account.id,
      name: "Уредник Еден",
    });
  });

  it("finds the account whatever the case of the address, and ignores spaces around it", async () => {
    const account = await seedReviewAccount(db, { email: "uredenik@example.test" });
    const result = await login(db, "  Uredenik@Example.TEST ", account.password, now);
    expect(result.ok).toBe(true);
  });

  it("gives each login its own token", async () => {
    const account = await seedReviewAccount(db);
    const first = await login(db, account.email, account.password, now);
    const second = await login(db, account.email, account.password, now);
    if (!first.ok || !second.ok) throw new Error("the login failed");
    expect(first.token).not.toBe(second.token);
    expect(await sessions()).toHaveLength(2);
  });

  it("refuses a wrong password and an unknown address the same way, and opens no session", async () => {
    const account = await seedReviewAccount(db);

    expect(await login(db, account.email, "not it", now)).toEqual({ ok: false, reason: "invalid" });
    expect(await login(db, "nobody@example.test", account.password, now)).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(await sessions()).toEqual([]);
  });

  it("checks a refusal that has no hash of its own against a dummy as costly as a real one", async () => {
    const checker = jest.mocked(verifyPassword);
    checker.mockClear();

    await login(db, "nobody@example.test", "x", now);

    expect(checker).toHaveBeenCalledTimes(1);
    expect(must(checker.mock.calls[0])[1]).toMatch(new RegExp("^pbkdf2[$]" + ITERATIONS + "[$]"));
  });

  it("locks the account for 15 minutes after the fifth wrong password in a row", async () => {
    const account = await seedReviewAccount(db);

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      expect(await login(db, account.email, "wrong", at(attempt))).toEqual({
        ok: false,
        reason: "invalid",
      });
    }
    expect((await accountRow(account.id)).lockedUntil).toBeNull();

    expect(await login(db, account.email, "wrong", at(5))).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect((await accountRow(account.id)).lockedUntil?.getTime()).toBe(at(5 + 15).getTime());

    // Locked: even the right password is refused, until the 15 minutes are over.
    expect(await login(db, account.email, account.password, at(6))).toEqual({
      ok: false,
      reason: "locked",
    });
    expect(await login(db, account.email, account.password, at(19))).toEqual({
      ok: false,
      reason: "locked",
    });
    expect(await sessions()).toEqual([]);
    expect((await login(db, account.email, account.password, at(21))).ok).toBe(true);
  });

  it("starts counting again after a lock has run out, and after a success", async () => {
    const account = await seedReviewAccount(db);
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await login(db, account.email, "wrong", at(attempt));
    }

    // 20 minutes later the lock is over: four wrong passwords do not lock it again.
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await login(db, account.email, "wrong", at(25 + attempt));
    }
    expect((await accountRow(account.id)).lockedUntil).toBeNull();
    expect((await login(db, account.email, account.password, at(31))).ok).toBe(true);

    // The success cleared the count: four more wrong ones still do not lock it.
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await login(db, account.email, "wrong", at(40 + attempt));
    }
    expect((await accountRow(account.id)).lockedUntil).toBeNull();
    expect((await login(db, account.email, account.password, at(50))).ok).toBe(true);
  });

  it("lets five simultaneous guesses through at most, not as many as are sent", async () => {
    const account = await seedReviewAccount(db);

    const results = await Promise.all(
      Array.from({ length: 12 }, () => login(db, account.email, "wrong", now)),
    );

    // Each guess is counted before it is checked, so a burst cannot outrun the lock.
    expect(results.filter((result) => !result.ok && result.reason === "invalid")).toHaveLength(5);
    expect(results.filter((result) => !result.ok && result.reason === "locked")).toHaveLength(7);
    expect((await accountRow(account.id)).lockedUntil).not.toBeNull();
  });

  it("refuses a disabled account, whatever the password, and opens no session", async () => {
    const account = await seedReviewAccount(db, { disabledAt: new Date("2026-12-01T00:00:00Z") });

    expect(await login(db, account.email, account.password, now)).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(await sessions()).toEqual([]);
  });
});

describe("reviewerFromRequest", () => {
  const open = async () => {
    const account = await seedReviewAccount(db, { name: "Уредник Два" });
    const result = await login(db, account.email, account.password, now);
    if (!result.ok) throw new Error("the login failed");
    return { account, token: result.token };
  };

  it("knows the reviewer of a live session, among other cookies", async () => {
    const { account, token } = await open();
    const request = new Request("https://site.test/pregled", {
      headers: { cookie: `a=b; p2060_review=${token}; c=d` },
    });
    expect(await reviewerFromRequest(db, request, at(60))).toEqual({
      id: account.id,
      name: "Уредник Два",
    });
  });

  it("rejects an expired session, down to the second", async () => {
    const { token } = await open();
    expect(
      await reviewerFromRequest(
        db,
        requestWith(token),
        new Date(now.getTime() + 30 * DAY_MS - 1000),
      ),
    ).not.toBeNull();
    expect(
      await reviewerFromRequest(db, requestWith(token), new Date(now.getTime() + 30 * DAY_MS)),
    ).toBeNull();
    expect(await reviewerFromRequest(db, requestWith(token), at(31 * 24 * 60))).toBeNull();
  });

  it("rejects a missing, malformed, altered or unknown token", async () => {
    const { token } = await open();
    const altered = `${token.slice(0, -1)}${token.endsWith("A") ? "B" : "A"}`;
    const noCookie = new Request("https://site.test/pregled");
    expect(await reviewerFromRequest(db, noCookie, now)).toBeNull();
    for (const bad of ["", "short", altered, `${token}x`, "../../etc/passwd", "%00"]) {
      expect(await reviewerFromRequest(db, requestWith(bad), now)).toBeNull();
    }
    expect(await reviewerFromRequest(db, undefined, now)).toBeNull();
  });

  it("stops knowing a reviewer whose account is disabled, with the session row still there", async () => {
    const { account, token } = await open();
    await db
      .update(reviewAccounts)
      .set({ disabledAt: new Date("2026-12-02T00:00:00Z") })
      .where(eq(reviewAccounts.id, account.id));
    expect(await reviewerFromRequest(db, requestWith(token), now)).toBeNull();
  });
});

describe("logout and the expiry of sessions", () => {
  it("deletes the session of the cookie, and no other", async () => {
    const account = await seedReviewAccount(db);
    const first = await login(db, account.email, account.password, now);
    const second = await login(db, account.email, account.password, now);
    if (!first.ok || !second.ok) throw new Error("the login failed");

    await logout(db, requestWith(first.token));

    expect(await reviewerFromRequest(db, requestWith(first.token), now)).toBeNull();
    expect(await reviewerFromRequest(db, requestWith(second.token), now)).not.toBeNull();
    expect(await sessions()).toHaveLength(1);
  });

  it("does nothing, and does not fail, without a cookie", async () => {
    await expect(logout(db, new Request("https://site.test/pregled"))).resolves.toBeUndefined();
  });

  it("deletes only the sessions that have expired, and says how many", async () => {
    const account = await seedReviewAccount(db);
    await db.insert(reviewSessions).values([
      { accountId: account.id, tokenHash: "old-1", expiresAt: new Date(now.getTime() - 1000) },
      { accountId: account.id, tokenHash: "old-2", expiresAt: new Date(now.getTime() - DAY_MS) },
      { accountId: account.id, tokenHash: "live", expiresAt: new Date(now.getTime() + DAY_MS) },
    ]);

    expect(await deleteExpiredSessions(db, now)).toBe(2);

    expect((await sessions()).map((session) => session.tokenHash)).toEqual(["live"]);
  });
});

describe("the cookie", () => {
  const https = new Request("https://site.test/api/review");
  const http = new Request("http://localhost:8081/api/review");

  it("is HttpOnly, SameSite=Lax, for 30 days, and Secure on https only", () => {
    expect(sessionCookie(https, "tok")).toBe(
      "p2060_review=tok; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000; Secure",
    );
    expect(sessionCookie(http, "tok")).toBe(
      "p2060_review=tok; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000",
    );
  });

  it("is cleared with the same attributes and no value", () => {
    expect(clearedCookie(https)).toBe(
      "p2060_review=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure",
    );
    expect(clearedCookie(http)).toBe("p2060_review=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0");
  });
});
