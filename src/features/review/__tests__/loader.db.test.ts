import type { ImmutableRequest } from "expo-server";

import type { AnyDb } from "@/db/atomic.server";
import {
  endorsements,
  mpPositions,
  mps,
  reviewAccounts,
  reviewSessions,
  roadmapItems,
  supporters,
} from "@/db/schema";
import { ROADMAP_SEED } from "@/features/roadmap/data/seed";
import { upsertSeed } from "@/features/roadmap/repository.server";
import { seedEndorsement, seedMp, seedReviewAccount, seedSupporter } from "@/test/fixtures";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { reviewLoader } from "../loader";
import { login } from "../session.server";

// `mock` in the name lets the `jest.mock` factory below read it when the loader asks for the database.
let mockDb: AnyDb;
let close: () => Promise<void>;

jest.mock("@/lib/env.server", () => ({
  ...jest.requireActual("@/lib/env.server"),
  requireDb: () => mockDb,
}));

const ORIGINAL_ENV = process.env;
const DAY_MS = 24 * 60 * 60 * 1000;

const request = (cookie?: string) =>
  ({
    url: "https://site.test/pregled",
    headers: new Headers(cookie ? { cookie } : {}),
  }) as unknown as ImmutableRequest;

const configured = () => {
  process.env = { ...ORIGINAL_ENV, NODE_ENV: "test", DATABASE_URL: "postgres://x:y@db.test/z" };
  delete process.env.SAMPLE_DATA;
};

// A live session: the cookie header, and the account's name.
async function signedIn(name = "Уредник Шест") {
  const account = await seedReviewAccount(mockDb, { name });
  const result = await login(mockDb, account.email, account.password, new Date());
  if (!result.ok) throw new Error("the login failed");
  return `p2060_review=${result.token}`;
}

beforeAll(async () => {
  ({ db: mockDb, close } = await testDb());
});
afterAll(async () => {
  await close();
});
beforeEach(async () => {
  configured();
  await mockDb.delete(reviewSessions);
  await mockDb.delete(reviewAccounts);
  await mockDb.delete(roadmapItems);
  await mockDb.delete(endorsements);
  await mockDb.delete(supporters);
  await mockDb.delete(mpPositions);
  await mockDb.delete(mps);
});
afterEach(() => {
  process.env = ORIGINAL_ENV;
});

describe("reviewLoader without a database (development)", () => {
  it("says the page needs one, and never invents an account", async () => {
    process.env = { ...ORIGINAL_ENV, NODE_ENV: "development" };
    delete process.env.DATABASE_URL;

    expect(await reviewLoader(request(), {})).toEqual({ state: "unavailable" });
  });
});

describe("reviewLoader: who may see what", () => {
  it("shows the login to a visitor with no cookie, a cookie that was never issued, or an expired session", async () => {
    expect(await reviewLoader(request(), {})).toEqual({ state: "login" });
    expect(await reviewLoader(request(`p2060_review=${"a".repeat(43)}`), {})).toEqual({
      state: "login",
    });

    const cookie = await signedIn();
    await mockDb.update(reviewSessions).set({ expiresAt: new Date(Date.now() - 1000) });
    expect(await reviewLoader(request(cookie), {})).toEqual({ state: "login" });
  });

  it("carries nothing of the data to a visitor who is not signed in", async () => {
    await seedEndorsement(mockDb, { name: "Не за очи", contactEmail: "tajna@example.test" });
    const data = await reviewLoader(request(), {});
    expect(JSON.stringify(data)).not.toContain("tajna");
    expect(JSON.stringify(data)).not.toContain("Не за очи");
  });
});

describe("reviewLoader: the review page's data", () => {
  it("is the reviewer's name, the pending endorsements in full, the roadmap, the MPs and the counts", async () => {
    await upsertSeed(mockDb, ROADMAP_SEED);
    const pending = await seedEndorsement(mockDb, {
      name: "Здружение Чека",
      title: "Сектор",
      website: "https://cheka.example/",
      quote: "Цитат",
      contactEmail: "kontakt@example.test",
    });
    await seedEndorsement(mockDb, { kind: "person", status: "approved" });
    await seedEndorsement(mockDb, { status: "approved" });
    await seedEndorsement(mockDb, { status: "rejected" });
    await seedSupporter(mockDb, { status: "confirmed", number: 1 });
    await seedSupporter(mockDb, { status: "confirmed", number: 2 });
    await seedSupporter(mockDb);
    await seedSupporter(mockDb, { status: "deleted", number: 3, email: null, emailHmac: null });
    const mp = await seedMp(mockDb, { name: "Име Едно" });
    await seedMp(mockDb);

    const cookie = await signedIn("Уредник Шест");
    const data = await reviewLoader(request(cookie), {});

    if (data.state !== "review") throw new Error(`expected the review state, got ${data.state}`);
    expect(data.reviewer).toEqual({ name: "Уредник Шест" });
    expect(data.pending.map((row) => row.id)).toContain(pending.id);
    expect(data.pending.find((row) => row.id === pending.id)).toEqual({
      id: pending.id,
      kind: "organisation",
      name: "Здружение Чека",
      title: "Сектор",
      website: "https://cheka.example/",
      quote: "Цитат",
      contactEmail: "kontakt@example.test",
      signedAt: pending.signedAt.toISOString(),
    });
    expect(data.counts).toMatchObject({
      confirmed: 2,
      pending: 1,
      deleted: 1,
      organisations: 1,
      experts: 1,
      mpsFor: 0,
    });
    expect(data.counts.mpsTotal).toBeGreaterThan(0);
    expect(data.mps.find((row) => row.id === mp.id)).toMatchObject({ name: "Име Едно" });

    expect(data.roadmap).toHaveLength(21);
    expect(data.roadmap[0]).toEqual({
      key: "milestone-1",
      kind: "milestone",
      lane: "now",
      order: 1,
      title: ROADMAP_SEED[0]?.title.mk,
      status: "current",
      progress: null,
      date: null,
      target: null,
      live: false,
    });
    // The milestones whose count the site takes from the database say so: editing it changes nothing.
    const byKey = new Map(data.roadmap.map((item) => [item.key, item]));
    expect(must(byKey.get("milestone-2"))).toMatchObject({ target: 1000, progress: 0, live: true });
    expect(must(byKey.get("milestone-9")).live).toBe(false);
    expect(must(byKey.get("demand-1")).kind).toBe("demand");
  });

  it("never carries a hash, a token, another reviewer or a field the page does not show", async () => {
    await seedReviewAccount(mockDb, { name: "Друг Уредник", email: "drug@example.test" });
    await seedEndorsement(mockDb, { reason: "internal", verifiedBy: "Некој" });
    const cookie = await signedIn();

    const text = JSON.stringify(await reviewLoader(request(cookie), {}));

    for (const secret of [
      "pbkdf2",
      "passwordHash",
      "tokenHash",
      "p2060_review",
      "Друг Уредник",
      "drug@example",
      "internal",
      "failedAttempts",
      cookie.split("=")[1] ?? "",
    ]) {
      expect(text).not.toContain(secret);
    }
  });
});

describe("reviewLoader: retention", () => {
  const seedDue = async () => {
    const account = await seedReviewAccount(mockDb);
    await mockDb.insert(reviewSessions).values({
      accountId: account.id,
      tokenHash: "expired",
      expiresAt: new Date(Date.now() - DAY_MS),
    });
    await seedSupporter(mockDb, { confirmExpiresAt: new Date(Date.now() - DAY_MS) });
    return seedEndorsement(mockDb, { createdAt: new Date(Date.now() - 31 * DAY_MS) });
  };

  it("deletes nothing for a visitor who is not signed in: no cookie, a forged one, an expired session", async () => {
    await seedDue();
    const expired = await signedIn();
    await mockDb.update(reviewSessions).set({ expiresAt: new Date(Date.now() - 1000) });

    expect(await reviewLoader(request(), {})).toEqual({ state: "login" });
    expect(await reviewLoader(request(`p2060_review=${"a".repeat(43)}`), {})).toEqual({
      state: "login",
    });
    expect(await reviewLoader(request(expired), {})).toEqual({ state: "login" });

    expect((await mockDb.select().from(reviewSessions)).length).toBe(2);
    expect((await mockDb.select().from(supporters)).length).toBe(1);
    expect((await mockDb.select().from(endorsements)).length).toBe(1);
  });

  it("deletes what has expired on a visit by a signed-in reviewer, before it reads the page's data", async () => {
    const stale = await seedDue();
    const cookie = await signedIn();

    const data = await reviewLoader(request(cookie), {});

    if (data.state !== "review") throw new Error("expected the review state");
    expect(data.pending.map((row) => row.id)).not.toContain(stale.id);
    expect(await mockDb.select().from(supporters)).toEqual([]);
    expect((await mockDb.select().from(reviewSessions)).map((row) => row.tokenHash)).not.toContain(
      "expired",
    );
  });
});
