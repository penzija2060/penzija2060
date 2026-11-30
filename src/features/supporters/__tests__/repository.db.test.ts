import { eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { supporters } from "@/db/schema";
import { hmac, sha256 } from "@/lib/hash";
import { serverEnv } from "@/lib/env.server";
import { seedSupporter, supporterRowCount } from "@/test/fixtures";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import {
  confirmedCount,
  confirmPledge,
  createPledge,
  deleteByManageToken,
  lastAssignedNumber,
  PLEDGE_CONSENT_VERSION,
  purgeExpiredPending,
  supporterByManageToken,
  supporterCounts,
} from "../repository.server";

const DAY_MS = 86400e3;
const now = new Date("2026-12-01T10:00:00.000Z");
const env = serverEnv();

let db: AnyDb;
let close: () => Promise<void>;

beforeEach(async () => {
  ({ db, close } = await testDb());
});
afterEach(async () => {
  await close();
});

const pledge = (email: string, language: "mk" | "en" = "mk", at = now) =>
  createPledge(db, env, { email, language, source: "/" }, at);

test("create → confirm assigns consecutive numbers and counts only confirmed", async () => {
  const a = await pledge("A@Example.com");
  const b = await pledge("b@example.com", "en");
  expect(await confirmedCount(db)).toBe(0);
  expect(await lastAssignedNumber(db)).toBe(0);
  expect(await confirmPledge(db, must(b.confirmToken), now)).toMatchObject({
    ok: true,
    number: 1,
    alreadyConfirmed: false,
  });
  expect(await confirmPledge(db, must(a.confirmToken), now)).toMatchObject({ ok: true, number: 2 });
  expect(await confirmedCount(db)).toBe(2);
  expect(await lastAssignedNumber(db)).toBe(2);
});

test("re-pledging: pending resends with a new token and kills the old one; confirmed sends nothing", async () => {
  const first = await pledge("a@example.com");
  const second = await pledge("a@example.com");
  expect(second.outcome).toBe("resent");
  expect(second.confirmToken).not.toBe(first.confirmToken);
  expect(await confirmPledge(db, must(first.confirmToken), now)).toEqual({
    ok: false,
    reason: "invalid",
  });
  expect(await confirmPledge(db, must(second.confirmToken), now)).toMatchObject({
    ok: true,
    number: 1,
  });
  const third = await pledge("A@example.com");
  expect(third.outcome).toBe("already_confirmed");
  expect(third.confirmToken).toBeUndefined();
  expect(await supporterRowCount(db)).toBe(1);
});

test("simultaneous pledges for one email create one row", async () => {
  const results = await Promise.all([1, 2, 3].map(() => pledge("x@example.com")));
  expect(await supporterRowCount(db)).toBe(1);
  expect(results.filter((r) => r.outcome === "created")).toHaveLength(1);
});

test("confirming twice is idempotent and re-issues a working manage token; expired and unknown tokens are rejected", async () => {
  const p = await pledge("a@example.com");
  const first = await confirmPledge(db, must(p.confirmToken), now);
  const again = await confirmPledge(db, must(p.confirmToken), now);
  expect(again).toMatchObject({ ok: true, number: 1, alreadyConfirmed: true });
  if (!first.ok || !again.ok) throw new Error("expected both confirmations to succeed");
  expect(again.manageToken).not.toBe("");
  expect(again.manageToken).not.toBe(first.manageToken);
  expect(await supporterByManageToken(db, again.manageToken)).toMatchObject({ number: 1 });
  expect(await supporterByManageToken(db, first.manageToken)).toBeNull();
  expect(first).toMatchObject({ alreadyConfirmed: false });
  const q = await pledge("late@example.com");
  expect(
    await confirmPledge(db, must(q.confirmToken), new Date(now.getTime() + 8 * DAY_MS)),
  ).toEqual({ ok: false, reason: "expired" });
  expect(await confirmPledge(db, "deadbeef".repeat(8), now)).toEqual({
    ok: false,
    reason: "invalid",
  });
});

test("deletion retires the number, lowers the count, invalidates the manage token, and allows a fresh join", async () => {
  const p = await pledge("a@example.com");
  const c = await confirmPledge(db, must(p.confirmToken), now);
  if (!c.ok) throw new Error("expected the confirmation to succeed");
  await deleteByManageToken(db, c.manageToken);
  expect(await confirmedCount(db)).toBe(0);
  expect(await lastAssignedNumber(db)).toBe(1);
  expect(await supporterByManageToken(db, c.manageToken)).toBeNull();
  const again = await pledge("a@example.com");
  expect(again.outcome).toBe("created");
  expect(await confirmPledge(db, must(again.confirmToken), now)).toMatchObject({
    ok: true,
    number: 2,
  });
});

test("two confirmations racing get distinct numbers", async () => {
  const [a, b] = await Promise.all([pledge("a@example.com"), pledge("b@example.com")]);
  const results = await Promise.all([
    confirmPledge(db, must(a.confirmToken), now),
    confirmPledge(db, must(b.confirmToken), now),
  ]);
  expect(new Set(results.map((r) => (r.ok ? r.number : -1)))).toEqual(new Set([1, 2]));
  expect(await confirmedCount(db)).toBe(2);
});

test("expired pending rows are purged, confirmed rows are not", async () => {
  await pledge("old@example.com");
  const c = await pledge("keep@example.com");
  await confirmPledge(db, must(c.confirmToken), now);
  await purgeExpiredPending(db, new Date(now.getTime() + 8 * DAY_MS));
  expect(await supporterRowCount(db)).toBe(1);
  expect(await confirmedCount(db)).toBe(1);
});

// What the table keeps about a person, and what a deletion removes.
describe("what is stored", () => {
  test("a pledge stores the lower-cased email, its HMAC and the token's SHA-256, never the token", async () => {
    const p = await createPledge(
      db,
      env,
      { email: "  Mixed@Example.COM ", language: "en", source: "/presmetaj" },
      now,
    );
    const token = must(p.confirmToken);
    const [row] = await db.select().from(supporters);
    expect(row).toMatchObject({
      email: "mixed@example.com",
      emailHmac: await hmac(env.emailHmacKey, "mixed@example.com"),
      confirmTokenHash: await sha256(token),
      status: "pending",
      number: null,
      manageTokenHash: null,
      language: "en",
      source: "/presmetaj",
    });
    expect(must(row).consentVersion).not.toBe("");
    expect(must(row).confirmExpiresAt.getTime()).toBe(now.getTime() + 7 * DAY_MS);
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain(token);
  });

  test("a resend keeps the page the person first joined from, and updates the language and consent version", async () => {
    await createPledge(
      db,
      env,
      { email: "a@example.com", language: "mk", source: "/presmetaj" },
      now,
    );
    // As if the row was written under an older consent text.
    await db.update(supporters).set({ consentVersion: "older" });
    const second = await createPledge(
      db,
      env,
      { email: "a@example.com", language: "en", source: "/recept/3" },
      now,
    );
    expect(second.outcome).toBe("resent");
    const [row] = await db.select().from(supporters);
    expect(row).toMatchObject({
      source: "/presmetaj",
      language: "en",
      consentVersion: PLEDGE_CONSENT_VERSION,
    });
  });

  test("a resend resets the 7 days from the new pledge", async () => {
    await pledge("a@example.com");
    const later = new Date(now.getTime() + 6 * DAY_MS);
    const second = await pledge("a@example.com", "mk", later);
    expect(second.outcome).toBe("resent");
    const [row] = await db.select().from(supporters);
    expect(must(row).confirmExpiresAt.getTime()).toBe(later.getTime() + 7 * DAY_MS);
    // Past the first 7 days, inside the new ones.
    const afterFirstExpiry = new Date(now.getTime() + 8 * DAY_MS);
    expect(await confirmPledge(db, must(second.confirmToken), afterFirstExpiry)).toMatchObject({
      ok: true,
      number: 1,
    });
  });

  test("deletion removes the email, its HMAC and the manage token, and keeps the number", async () => {
    const p = await pledge("a@example.com");
    const c = await confirmPledge(db, must(p.confirmToken), now);
    if (!c.ok) throw new Error("expected the confirmation to succeed");
    const deleted = await deleteByManageToken(db, c.manageToken, new Date(now.getTime() + DAY_MS));
    expect(deleted).toEqual({ email: "a@example.com", language: "mk" });
    const [row] = await db.select().from(supporters);
    expect(row).toMatchObject({
      email: null,
      emailHmac: null,
      manageTokenHash: null,
      status: "deleted",
      number: 1,
    });
    expect(must(row).deletedAt?.getTime()).toBe(now.getTime() + DAY_MS);
  });

  test("deleting twice, or with an unknown token, deletes nothing and returns null", async () => {
    const p = await pledge("a@example.com");
    const c = await confirmPledge(db, must(p.confirmToken), now);
    if (!c.ok) throw new Error("expected the confirmation to succeed");
    expect(await deleteByManageToken(db, "00".repeat(32))).toBeNull();
    expect(await deleteByManageToken(db, c.manageToken)).not.toBeNull();
    expect(await deleteByManageToken(db, c.manageToken)).toBeNull();
  });

  test("a deleted pledge's old confirmation link never issues a manage token again", async () => {
    const p = await pledge("a@example.com");
    const c = await confirmPledge(db, must(p.confirmToken), now);
    if (!c.ok) throw new Error("expected the confirmation to succeed");
    await deleteByManageToken(db, c.manageToken);
    expect(await confirmPledge(db, must(p.confirmToken), now)).toEqual({
      ok: false,
      reason: "invalid",
    });
    const [row] = await db.select().from(supporters);
    expect(must(row).manageTokenHash).toBeNull();
  });

  test("a pending pledge has no manage token, so it cannot be looked up or deleted", async () => {
    const p = await pledge("a@example.com");
    expect(await supporterByManageToken(db, must(p.confirmToken))).toBeNull();
    expect(await deleteByManageToken(db, must(p.confirmToken))).toBeNull();
    expect(await supporterRowCount(db)).toBe(1);
  });
});

test("every 50th pledge purges the expired pending rows", async () => {
  const expired = await seedSupporter(db, {
    confirmExpiresAt: new Date(now.getTime() - DAY_MS),
  });
  const confirmed = await seedSupporter(db, {
    status: "confirmed",
    number: 99,
    confirmExpiresAt: new Date(now.getTime() - DAY_MS),
  });
  for (let n = 0; n < 50; n += 1) await pledge(`person-${n}@example.com`);
  expect(await db.select().from(supporters).where(eq(supporters.id, expired.id))).toHaveLength(0);
  expect(await db.select().from(supporters).where(eq(supporters.id, confirmed.id))).toHaveLength(1);
});

test("supporterCounts: confirmed, pending and deleted in one query, zero when there are none", async () => {
  expect(await supporterCounts(db)).toEqual({ confirmed: 0, pending: 0, deleted: 0 });

  await seedSupporter(db, { status: "confirmed", number: 1 });
  await seedSupporter(db, { status: "confirmed", number: 2 });
  await seedSupporter(db);
  await seedSupporter(db, { status: "deleted", number: 3, email: null, emailHmac: null });
  await seedSupporter(db, { status: "deleted", number: 4, email: null, emailHmac: null });
  await seedSupporter(db, { status: "deleted", number: 5, email: null, emailHmac: null });

  expect(await supporterCounts(db)).toEqual({ confirmed: 2, pending: 1, deleted: 3 });
});

test("purgeExpiredPending says how many pending pledges it deleted", async () => {
  await seedSupporter(db, { confirmExpiresAt: new Date(now.getTime() - DAY_MS) });
  await seedSupporter(db, { confirmExpiresAt: new Date(now.getTime() - 2 * DAY_MS) });
  await seedSupporter(db, { confirmExpiresAt: new Date(now.getTime() + DAY_MS) });

  expect(await purgeExpiredPending(db, now)).toBe(2);
  expect(await supporterRowCount(db)).toBe(1);
});
