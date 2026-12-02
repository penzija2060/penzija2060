import type { AnyDb } from "@/db/atomic.server";
import { endorsements, rateLimits, reviewAccounts, reviewSessions, supporters } from "@/db/schema";
import { seedEndorsement, seedReviewAccount, seedSupporter } from "@/test/fixtures";
import { testDb } from "@/test/pglite";

import { retentionGuard, runRetention, tryRetention } from "../retention.server";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const now = new Date("2026-12-31T12:00:00.000Z");
const ago = (ms: number) => new Date(now.getTime() - ms);
const ahead = (ms: number) => new Date(now.getTime() + ms);

let db: AnyDb;
let close: () => Promise<void>;
let consoleError: jest.SpyInstance;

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
  await db.delete(supporters);
  await db.delete(rateLimits);
  consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  consoleError.mockRestore();
});

const slugs = async () => (await db.select().from(endorsements)).map((row) => row.slug).sort();

describe("runRetention: pending endorsements that nobody decided in 30 days", () => {
  it("deletes a pending one of 31 days and keeps one of 29, and one of exactly 30", async () => {
    await seedEndorsement(db, { slug: "stara", createdAt: ago(31 * DAY_MS) });
    await seedEndorsement(db, { slug: "nova", createdAt: ago(29 * DAY_MS) });
    await seedEndorsement(db, { slug: "tocno-30", createdAt: ago(30 * DAY_MS) });

    const result = await runRetention(db, now);

    expect(result.endorsements).toBe(1);
    expect(await slugs()).toEqual(["nova", "tocno-30"]);
  });

  it("keeps a decided endorsement however old: the decision and its reviewer are the record", async () => {
    await seedEndorsement(db, {
      slug: "odobrena",
      status: "approved",
      createdAt: ago(400 * DAY_MS),
    });
    await seedEndorsement(db, {
      slug: "odbiena",
      status: "rejected",
      reason: "duplicate",
      verifiedBy: "Уредник",
      createdAt: ago(400 * DAY_MS),
    });

    expect((await runRetention(db, now)).endorsements).toBe(0);
    expect(await slugs()).toEqual(["odbiena", "odobrena"]);
  });
});

describe("runRetention: the rest of what the privacy page promises", () => {
  it("deletes pending pledges past their 7 days, and only those", async () => {
    await seedSupporter(db, { confirmExpiresAt: ago(1000) });
    await seedSupporter(db, { confirmExpiresAt: ahead(DAY_MS) });
    await seedSupporter(db, { status: "confirmed", number: 1, confirmExpiresAt: ago(40 * DAY_MS) });

    const result = await runRetention(db, now);

    expect(result.pledges).toBe(1);
    expect(await db.select().from(supporters)).toHaveLength(2);
  });

  it("deletes rate-limit rows whose window has ended", async () => {
    await db.insert(rateLimits).values([
      { key: "ended", count: 4, resetAt: ago(1000) },
      { key: "open", count: 1, resetAt: ahead(HOUR_MS) },
    ]);

    const result = await runRetention(db, now);

    expect(result.limits).toBe(1);
    expect((await db.select().from(rateLimits)).map((row) => row.key)).toEqual(["open"]);
  });

  it("deletes review sessions past their 30 days, never an account", async () => {
    const account = await seedReviewAccount(db);
    await db.insert(reviewSessions).values([
      { accountId: account.id, tokenHash: "gone", expiresAt: ago(1000) },
      { accountId: account.id, tokenHash: "live", expiresAt: ahead(DAY_MS) },
    ]);

    const result = await runRetention(db, now);

    expect(result.sessions).toBe(1);
    expect((await db.select().from(reviewSessions)).map((row) => row.tokenHash)).toEqual(["live"]);
    expect(await db.select().from(reviewAccounts)).toHaveLength(1);
  });

  it("is one statement, whatever is due", async () => {
    await seedSupporter(db, { confirmExpiresAt: ago(1000) });
    await db.insert(rateLimits).values({ key: "ended", count: 4, resetAt: ago(1000) });
    const execute = jest.spyOn(db, "execute");
    const select = jest.spyOn(db, "select");
    const remove = jest.spyOn(db, "delete");

    expect(await runRetention(db, now)).toEqual({
      pledges: 1,
      endorsements: 0,
      limits: 1,
      sessions: 0,
    });

    expect(execute).toHaveBeenCalledTimes(1);
    expect(select).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it("reports zeros, and changes nothing, when nothing is due", async () => {
    await seedEndorsement(db, { createdAt: ago(DAY_MS) });
    expect(await runRetention(db, now)).toEqual({
      pledges: 0,
      endorsements: 0,
      limits: 0,
      sessions: 0,
    });
  });
});

describe("tryRetention: housekeeping never fails the request that triggered it", () => {
  it("returns the counts when it works", async () => {
    await seedSupporter(db, { confirmExpiresAt: ago(1000) });
    expect(await tryRetention(db, now)).toMatchObject({ pledges: 1 });
  });

  it("swallows a failure and logs only its name and SQLSTATE", async () => {
    const failing = {
      execute: () => {
        throw Object.assign(new Error("secret@example.test"), { code: "57P01" });
      },
    } as unknown as AnyDb;

    await expect(tryRetention(failing, now)).resolves.toBeNull();

    const logged = consoleError.mock.calls.flat().join(" ");
    expect(logged).toContain("Error 57P01");
    expect(logged).not.toContain("secret@");
  });
});

describe("retentionGuard: at most once an hour", () => {
  it("runs on the first call, skips the calls of the next hour, runs again after it", async () => {
    const touch = retentionGuard();
    await seedSupporter(db, { confirmExpiresAt: ago(1000) });

    expect(await touch(db, now)).toMatchObject({ pledges: 1 });

    await seedSupporter(db, { confirmExpiresAt: ago(1000) });
    expect(await touch(db, ahead(HOUR_MS - 1))).toBeNull();
    expect(await db.select().from(supporters)).toHaveLength(1);

    expect(await touch(db, ahead(HOUR_MS))).toMatchObject({ pledges: 1 });
    expect(await db.select().from(supporters)).toHaveLength(0);
  });

  it("lets only one of several simultaneous calls run", async () => {
    const touch = retentionGuard();
    await seedSupporter(db, { confirmExpiresAt: ago(1000) });

    const results = await Promise.all([touch(db, now), touch(db, now), touch(db, now)]);

    expect(results.filter((result) => result !== null)).toHaveLength(1);
  });

  it("does not try again within the hour after a failure, and never rejects", async () => {
    const touch = retentionGuard();
    const remove = jest.fn(() => {
      throw new Error("down");
    });
    const failing = { execute: remove } as unknown as AnyDb;

    await expect(touch(failing, now)).resolves.toBeNull();
    const attempts = remove.mock.calls.length;
    expect(attempts).toBeGreaterThan(0);
    await expect(touch(failing, ahead(HOUR_MS / 2))).resolves.toBeNull();

    expect(remove).toHaveBeenCalledTimes(attempts);
  });

  it("keeps a guard of its own per instance", async () => {
    const first = retentionGuard();
    const second = retentionGuard();
    expect(await first(db, now)).not.toBeNull();
    expect(await second(db, now)).not.toBeNull();
  });
});
