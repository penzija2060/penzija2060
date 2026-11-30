import { eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { reviewAccounts, reviewSessions } from "@/db/schema";
import { seedReviewAccount } from "@/test/fixtures";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { addReviewer, disableReviewer, listReviewers, resetReviewer } from "../accounts.server";
import { login } from "../session.server";
import { verifyPassword } from "../utils/password";

const now = new Date("2026-12-03T10:00:00.000Z");

let db: AnyDb;
let close: () => Promise<void>;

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

const rows = () => db.select().from(reviewAccounts);

describe("addReviewer", () => {
  it("makes the account and returns a one-time password that signs it in, stored only as a hash", async () => {
    const added = await addReviewer(db, " Uredenik@Example.TEST ", "  Уредник на Пензија 2060 ");

    expect(added).toMatchObject({
      email: "uredenik@example.test",
      name: "Уредник на Пензија 2060",
    });
    expect(added.password).toMatch(/^([a-z2-9]{5}-){3}[a-z2-9]{5}$/);
    const [row] = await rows();
    expect(must(row).passwordHash).toMatch(/^pbkdf2\$100000\$/);
    expect(JSON.stringify(await rows())).not.toContain(added.password);
    await expect(verifyPassword(added.password, must(row).passwordHash)).resolves.toBe(true);
    expect((await login(db, added.email, added.password, now)).ok).toBe(true);
  });

  it("refuses an address that is not one, an empty name, and an address that is taken", async () => {
    await expect(addReviewer(db, "not an address", "Уредник")).rejects.toThrow(
      /e-mail address|email/i,
    );
    await expect(addReviewer(db, "a@example.test", "  ")).rejects.toThrow(/name/i);
    await addReviewer(db, "a@example.test", "Уредник");
    await expect(addReviewer(db, "A@Example.test", "Друг")).rejects.toThrow(/already/i);
    expect(await rows()).toHaveLength(1);
  });
});

describe("resetReviewer", () => {
  it("gives a new password, signs every session out, and clears a lock and a failed count", async () => {
    const account = await seedReviewAccount(db, {
      failedAttempts: 3,
      lockedUntil: new Date(now.getTime() + 60_000),
    });
    const session = await login(
      db,
      account.email,
      account.password,
      new Date(now.getTime() + 120_000),
    );
    expect(session.ok).toBe(true);
    await db.insert(reviewSessions).values({
      accountId: account.id,
      tokenHash: "another",
      expiresAt: new Date(now.getTime() + 1e9),
    });

    const reset = await resetReviewer(db, account.email);

    expect(reset.password).not.toBe(account.password);
    expect(await db.select().from(reviewSessions)).toEqual([]);
    const [row] = await db.select().from(reviewAccounts).where(eq(reviewAccounts.id, account.id));
    expect(must(row)).toMatchObject({ failedAttempts: 0, lockedUntil: null });
    expect((await login(db, account.email, account.password, now)).ok).toBe(false);
    expect((await login(db, account.email, reset.password, now)).ok).toBe(true);
  });

  it("enables a disabled account again, and says it did", async () => {
    const account = await seedReviewAccount(db, { disabledAt: new Date("2026-12-01T00:00:00Z") });

    const reset = await resetReviewer(db, account.email);

    expect(reset.wasDisabled).toBe(true);
    expect(must((await rows())[0]).disabledAt).toBeNull();
  });

  it("refuses an address it does not know", async () => {
    await expect(resetReviewer(db, "nobody@example.test")).rejects.toThrow(/no reviewer/i);
  });
});

describe("disableReviewer", () => {
  it("stops the account signing in, and signs its sessions out", async () => {
    const account = await seedReviewAccount(db);
    await login(db, account.email, account.password, now);

    await disableReviewer(db, account.email.toUpperCase());

    expect(must((await rows())[0]).disabledAt).not.toBeNull();
    expect(await db.select().from(reviewSessions)).toEqual([]);
    expect((await login(db, account.email, account.password, now)).ok).toBe(false);
  });

  it("refuses an address it does not know", async () => {
    await expect(disableReviewer(db, "nobody@example.test")).rejects.toThrow(/no reviewer/i);
  });
});

describe("listReviewers", () => {
  it("lists email, name and state, locked and disabled included, and never a hash or a token", async () => {
    await seedReviewAccount(db, { email: "b@example.test", name: "Втор" });
    await seedReviewAccount(db, {
      email: "a@example.test",
      name: "Прв",
      lockedUntil: new Date(now.getTime() + 60_000),
    });
    await seedReviewAccount(db, {
      email: "c@example.test",
      name: "Трет",
      disabledAt: new Date("2026-12-01T00:00:00Z"),
    });
    // A lock that has run out is no lock.
    await seedReviewAccount(db, {
      email: "d@example.test",
      name: "Четврт",
      lockedUntil: new Date(now.getTime() - 60_000),
    });

    const list = await listReviewers(db, now);

    expect(list.map((row) => [row.email, row.state])).toEqual([
      ["a@example.test", "locked"],
      ["b@example.test", "active"],
      ["c@example.test", "disabled"],
      ["d@example.test", "active"],
    ]);
    const text = JSON.stringify(list);
    expect(text).not.toContain("pbkdf2");
    expect(text).not.toContain("passwordHash");
  });

  it("is empty when there are no accounts", async () => {
    expect(await listReviewers(db, now)).toEqual([]);
  });
});
