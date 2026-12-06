import { count } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { rateLimits } from "@/db/schema";
import { sha256 } from "@/lib/hash";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import {
  checkRateLimit,
  clientKey,
  deleteExpiredLimits,
  rateLimitEmailKey,
} from "@/lib/rateLimit.server";

const now = new Date("2026-12-01T10:00:00.000Z");

let db: AnyDb;
let close: () => Promise<void>;

beforeEach(async () => {
  ({ db, close } = await testDb());
});
afterEach(async () => {
  await close();
});

test("three calls are allowed at limit 3 per 60 s, the fourth is not and says when to retry", async () => {
  for (let n = 0; n < 3; n += 1) {
    expect(await checkRateLimit(db, "k", 3, 60, now)).toEqual({
      allowed: true,
      retryAfterSeconds: 0,
    });
  }
  const fourth = await checkRateLimit(db, "k", 3, 60, new Date(now.getTime() + 10_000));
  expect(fourth.allowed).toBe(false);
  expect(fourth.retryAfterSeconds).toBeGreaterThan(0);
  expect(fourth.retryAfterSeconds).toBeLessThanOrEqual(60);
  expect(fourth.retryAfterSeconds).toBe(50);
});

test("the window ends: after 61 s the key is allowed again and counts from one", async () => {
  for (let n = 0; n < 4; n += 1) await checkRateLimit(db, "k", 3, 60, now);
  const later = new Date(now.getTime() + 61_000);
  expect(await checkRateLimit(db, "k", 3, 60, later)).toEqual({
    allowed: true,
    retryAfterSeconds: 0,
  });
  expect(await checkRateLimit(db, "k", 3, 60, later)).toMatchObject({ allowed: true });
  expect(await checkRateLimit(db, "k", 3, 60, later)).toMatchObject({ allowed: true });
  expect(await checkRateLimit(db, "k", 3, 60, later)).toMatchObject({ allowed: false });
});

test("ten simultaneous calls at limit 3 allow exactly three", async () => {
  const results = await Promise.all(
    Array.from({ length: 10 }, () => checkRateLimit(db, "k", 3, 60, now)),
  );
  expect(results.filter((r) => r.allowed)).toHaveLength(3);
});

test("keys are independent", async () => {
  for (let n = 0; n < 4; n += 1) await checkRateLimit(db, "a", 3, 60, now);
  expect(await checkRateLimit(db, "a", 3, 60, now)).toMatchObject({ allowed: false });
  expect(await checkRateLimit(db, "b", 3, 60, now)).toMatchObject({ allowed: true });
});

test("a check never cleans up on the way (it spends no subrequest of its own); deleteExpiredLimits deletes the rows whose window has ended, and only those", async () => {
  // A row lives at most its own window: no extra keep period after it ends.
  await checkRateLimit(db, "ended", 3, 60, new Date(now.getTime() - 120_000));
  await checkRateLimit(db, "ended-just-now", 3, 60, new Date(now.getTime() - 60_001));
  await checkRateLimit(db, "live", 3, 3_600, new Date(now.getTime() - 30_000));
  for (let n = 0; n < 50; n += 1) await checkRateLimit(db, `fresh-${n}`, 3, 60, now);
  expect(
    (await db.select({ key: rateLimits.key }).from(rateLimits)).map((row) => row.key),
  ).toContain("ended");

  expect(await deleteExpiredLimits(db, now)).toBe(2);

  const keys = (await db.select({ key: rateLimits.key }).from(rateLimits)).map((row) => row.key);
  expect(keys).not.toContain("ended");
  expect(keys).not.toContain("ended-just-now");
  expect(keys).toContain("live");
  const [total] = await db.select({ total: count() }).from(rateLimits);
  expect(must(total).total).toBe(51);
});

describe("keys", () => {
  const request = (headers: Record<string, string>) =>
    new Request("https://example.test/api/pledge", { method: "POST", headers });

  test("the client key changes with the day, so one address is not tracked across days", async () => {
    const req = request({ "x-real-ip": "203.0.113.7" });
    const monday = await clientKey(req, "salt", "2026-12-01");
    const tuesday = await clientKey(req, "salt", "2026-12-02");
    expect(monday).not.toBe(tuesday);
    expect(monday).toMatch(/^[0-9a-f]{64}$/);
    expect(monday).not.toContain("203.0.113.7");
  });

  test("the client key reads x-real-ip only, and an absent header still gets one shared key", async () => {
    const a = await clientKey(request({ "x-real-ip": "203.0.113.7" }), "salt", "2026-12-01");
    const spoofed = await clientKey(
      request({
        "x-real-ip": "203.0.113.7",
        "x-forwarded-for": "198.51.100.1",
        "cf-connecting-ip": "198.51.100.2",
      }),
      "salt",
      "2026-12-01",
    );
    expect(spoofed).toBe(a);
    const none = await clientKey(
      request({ "x-forwarded-for": "198.51.100.1" }),
      "salt",
      "2026-12-01",
    );
    const alsoNone = await clientKey(request({}), "salt", "2026-12-01");
    expect(none).toBe(alsoNone);
    expect(none).not.toBe(a);
  });

  test("the email key is a salted HMAC, not the plain SHA-256", async () => {
    const key = await rateLimitEmailKey("salt", "a@x");
    expect(key).not.toBe(await sha256("a@x"));
    expect(key).not.toBe(await rateLimitEmailKey("another-salt", "a@x"));
    expect(key).toBe(await rateLimitEmailKey("salt", "a@x"));
  });
});
