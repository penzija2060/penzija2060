import type { ImmutableRequest } from "expo-server";

import middleware from "@/app/+middleware";
import { GET as health } from "@/app/api/health+api";
import { GET as llmsFull } from "@/app/llms-full.txt+api";
import type { AnyDb } from "@/db/atomic.server";
import { handleEndorse, type EndorseDeps } from "@/features/allies/api.server";
import { AGREEMENT_CONSENT_VERSION } from "@/features/allies/data/agreement";
import { alliesLoader } from "@/features/allies/loader";
import { homeLoader } from "@/features/home/loader";
import { handleMpsCsv } from "@/features/mps/csv.server";
import { mpsLoader } from "@/features/mps/loader";
import { setPosition } from "@/features/mps/repository.server";
import { handleReview } from "@/features/review/api.server";
import { reviewLoader } from "@/features/review/loader";
import { login } from "@/features/review/session.server";
import { ROADMAP_SEED } from "@/features/roadmap/data/seed";
import { pathLoader } from "@/features/roadmap/loader";
import { upsertSeed } from "@/features/roadmap/repository.server";
import {
  handleConfirm,
  handlePledge,
  handleUnsubscribe,
  type ApiDeps,
} from "@/features/supporters/api.server";
import { dobredojdeLoader, odjaviLoader, potvrdiLoader } from "@/features/supporters/loader";
import { confirmPledge, createPledge } from "@/features/supporters/repository.server";
import { serverEnv, type ServerEnv } from "@/lib/env.server";
import { seedEndorsement, seedMp, seedReviewAccount, seedSupporter } from "@/test/fixtures";
import { must } from "@/test/must";
import { countedDb, SUBREQUEST_BUDGET, type CountedDb } from "@/test/subrequests";

// Every request path of the site, at its worst, against the subrequest budget of EAS Hosting (see
// `src/test/subrequests.ts`): each Neon statement and each Resend send is one. The loaders and the
// health route ask `requireDb` / `createDb` for the database and get the counting one; the handlers
// take it as a dependency. The home page's hourly housekeeping is made due on every call, which is
// its worst case.

// `mock` in the name lets the `jest.mock` factories below read it.
let mockCounted: CountedDb;

jest.mock("@/lib/env.server", () => ({
  ...jest.requireActual("@/lib/env.server"),
  requireDb: () => mockCounted.db,
}));
jest.mock("@/db/client.server", () => ({ createDb: () => mockCounted.db }));
jest.mock("@/lib/retention.server", () => {
  const actual =
    jest.requireActual<typeof import("@/lib/retention.server")>("@/lib/retention.server");
  return { ...actual, touchRetention: actual.tryRetention };
});

const ORIGINAL_ENV = process.env;
const ORIGIN = "https://site.test";
const now = () => new Date();

let db: AnyDb;
let sends: number;
let consoleSpies: jest.SpyInstance[];

const get = (path: string, cookie?: string) =>
  ({
    url: `${ORIGIN}${path}`,
    method: "GET",
    headers: new Headers(cookie ? { cookie } : {}),
  }) as unknown as ImmutableRequest;

// The Markdown twin through the middleware; it must answer, never pass through.
async function twin(path: string) {
  const response = await middleware(get(path));
  if (!(response instanceof Response)) throw new Error(`${path} was not answered`);
  expect(response.status).toBe(200);
}

const post = (path: string, body: unknown, cookie?: string) =>
  new Request(`${ORIGIN}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: ORIGIN,
      "x-penzija-2060": "1",
      "x-real-ip": "203.0.113.7",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });

const env = (): ServerEnv => ({
  ...serverEnv(),
  sampleMode: false,
  production: false,
  resendApiKey: "re_test",
  emailFrom: "Пензија 2060 <test@example.test>",
});

// The sends are counted; the background task runs at once so its send is counted too.
const pledgeDeps = (): ApiDeps => ({
  env: env(),
  db: () => db,
  now,
  send: async () => {
    sends += 1;
  },
  background: (task) => void task(),
  siteOrigin: () => ORIGIN,
});
const endorseDeps = (): EndorseDeps => ({ env: env(), db: () => db, now });

// A reviewer with a live session: the cookie header.
async function reviewerCookie(): Promise<string> {
  const account = await seedReviewAccount(db);
  const result = await login(db, account.email, account.password, now());
  if (!result.ok) throw new Error("the login failed");
  return `p2060_review=${result.token}`;
}

// Enough rows that every branch of every read has work: the roadmap, members with positions, an
// approved and a pending endorsement, pledges of every status.
async function seedSite() {
  await upsertSeed(db, ROADMAP_SEED);
  const first = await seedMp(db);
  await seedMp(db, { party: "Партија Б" });
  await setPosition(db, {
    mpId: first.id,
    position: "for",
    date: "2026-11-01",
    sourceUrl: "https://example.test/za",
    recordedBy: "Уредник",
  });
  await seedEndorsement(db, { status: "approved" });
  await seedEndorsement(db, { kind: "person", status: "approved" });
  await seedEndorsement(db);
  await seedSupporter(db, { status: "confirmed", number: 1001 });
  await seedSupporter(db);
  await seedSupporter(db, { status: "deleted", number: 1002, email: null, emailHmac: null });
}

// A pledge made through the repository, confirmed or not; returns its tokens.
async function pledged(email: string, confirm: boolean) {
  const { confirmToken } = await createPledge(
    db,
    env(),
    { email, language: "mk", source: "/" },
    now(),
  );
  const token = must(confirmToken, "the confirm token");
  if (!confirm) return { confirmToken: token, manageToken: "" };
  const confirmed = await confirmPledge(db, token, now());
  if (!confirmed.ok) throw new Error("the confirmation failed");
  return { confirmToken: token, manageToken: confirmed.manageToken };
}

type Case = { path: string; run: () => unknown };

const counts: Record<string, number> = {};

async function measure({ path, run }: Case): Promise<number> {
  sends = 0;
  mockCounted.reset();
  await run();
  const total = mockCounted.statements() + sends;
  counts[path] = total;
  return total;
}

beforeAll(async () => {
  mockCounted = await countedDb();
  db = mockCounted.db;
  process.env = { ...ORIGINAL_ENV, NODE_ENV: "test", DATABASE_URL: "postgres://x:y@db.test/z" };
  delete process.env.SAMPLE_DATA;
  consoleSpies = (["log", "error"] as const).map((method) =>
    jest.spyOn(console, method).mockImplementation(() => undefined),
  );
  await seedSite();
});
afterAll(async () => {
  process.env = ORIGINAL_ENV;
  for (const spy of consoleSpies) spy.mockRestore();
  await mockCounted.close();
});

describe(`every request path sends at most ${SUBREQUEST_BUDGET} subrequests`, () => {
  const cases: Case[] = [
    { path: "/ (home, housekeeping due)", run: () => homeLoader(get("/"), {}) },
    { path: "/patot", run: () => pathLoader(get("/patot"), {}) },
    { path: "/sojuznici", run: () => alliesLoader(get("/sojuznici"), {}) },
    { path: "/pratenici", run: () => mpsLoader(get("/pratenici"), {}) },
    { path: "/index.md", run: () => twin("/index.md") },
    { path: "/patot.md", run: () => twin("/patot.md") },
    { path: "/sojuznici.md", run: () => twin("/sojuznici.md") },
    { path: "/pratenici.md", run: () => twin("/en/pratenici.md") },
    {
      path: "/llms-full.txt",
      run: async () => {
        const response = await llmsFull(new Request(`${ORIGIN}/llms-full.txt`));
        expect(response.status).toBe(200);
      },
    },
    {
      path: "/api/csv/pratenici",
      run: () => handleMpsCsv(new Request(`${ORIGIN}/api/csv/pratenici`)),
    },
    { path: "/potvrdi", run: () => potvrdiLoader(get(`/potvrdi?t=${"a".repeat(43)}`), {}) },
    {
      path: "/dobredojde",
      run: async () => {
        const { manageToken } = await pledged("welcome@example.test", true);
        mockCounted.reset();
        await dobredojdeLoader(get(`/dobredojde?m=${manageToken}`), {});
      },
    },
    {
      path: "/odjavi",
      run: async () => {
        const { manageToken } = await pledged("leaving@example.test", true);
        mockCounted.reset();
        await odjaviLoader(get(`/odjavi?m=${manageToken}`), {});
      },
    },
    {
      path: "/pregled (signed in)",
      run: async () => {
        const cookie = await reviewerCookie();
        mockCounted.reset();
        const data = await reviewLoader(get("/pregled", cookie), {});
        expect(data.state).toBe("review");
      },
    },
    { path: "/api/health", run: () => health() },
    {
      path: "/api/pledge (new address: email sent)",
      run: async () => {
        const response = await handlePledge(
          post("/api/pledge", {
            email: "new@example.test",
            language: "mk",
            source: "/",
            website: "",
          }),
          pledgeDeps(),
        );
        expect(response.status).toBe(200);
        expect(sends).toBe(1);
      },
    },
    {
      path: "/api/pledge (pending address: email resent)",
      run: async () => {
        await pledged("again@example.test", false);
        mockCounted.reset();
        await handlePledge(
          post("/api/pledge", {
            email: "again@example.test",
            language: "mk",
            source: "/",
            website: "",
          }),
          pledgeDeps(),
        );
        expect(sends).toBe(1);
      },
    },
    {
      path: "/api/pledge (confirmed address)",
      run: async () => {
        await pledged("done@example.test", true);
        mockCounted.reset();
        await handlePledge(
          post("/api/pledge", {
            email: "done@example.test",
            language: "mk",
            source: "/",
            website: "",
          }),
          pledgeDeps(),
        );
        expect(sends).toBe(0);
      },
    },
    {
      path: "/api/potvrdi (first and repeated confirmation)",
      run: async () => {
        const { confirmToken } = await pledged("confirm@example.test", false);
        mockCounted.reset();
        const first = await handleConfirm(post("/api/potvrdi", { t: confirmToken }), pledgeDeps());
        expect(first.status).toBe(200);
        const firstCount = mockCounted.statements();
        mockCounted.reset();
        await handleConfirm(post("/api/potvrdi", { t: confirmToken }), pledgeDeps());
        counts["/api/potvrdi (first confirmation)"] = firstCount;
      },
    },
    {
      path: "/api/odjavi (email sent)",
      run: async () => {
        const { manageToken } = await pledged("delete@example.test", true);
        mockCounted.reset();
        const response = await handleUnsubscribe(
          post("/api/odjavi", { m: manageToken }),
          pledgeDeps(),
        );
        expect(await response.json()).toEqual({ ok: true });
        expect(sends).toBe(1);
      },
    },
    {
      path: "/api/endorse",
      run: async () => {
        const response = await handleEndorse(
          post("/api/endorse", {
            kind: "organisation",
            name: "Здружение Пример",
            title: "Здружение",
            website: "https://primer.example",
            quote: "Една реченица.",
            contactEmail: "contact@example.test",
            publishConsentVersion: AGREEMENT_CONSENT_VERSION,
            language: "mk",
            website_confirm: "",
          }),
          endorseDeps(),
        );
        expect(response.status).toBe(200);
      },
    },
    {
      path: "/api/review (login)",
      run: async () => {
        const account = await seedReviewAccount(db);
        mockCounted.reset();
        const response = await handleReview(
          db,
          post("/api/review", {
            action: "login",
            email: account.email,
            password: account.password,
          }),
        );
        expect(response.status).toBe(200);
      },
    },
    {
      path: "/api/review (decideEndorsement)",
      run: async () => {
        const cookie = await reviewerCookie();
        const pending = await seedEndorsement(db);
        mockCounted.reset();
        const response = await handleReview(
          db,
          post(
            "/api/review",
            {
              action: "decideEndorsement",
              id: pending.id,
              decision: "approved",
              verifiedHow: "телефон",
            },
            cookie,
          ),
        );
        expect(response.status).toBe(200);
      },
    },
    {
      path: "/api/review (setRoadmap)",
      run: async () => {
        const cookie = await reviewerCookie();
        mockCounted.reset();
        const response = await handleReview(
          db,
          post(
            "/api/review",
            { action: "setRoadmap", key: "milestone-3", status: "current" },
            cookie,
          ),
        );
        expect(response.status).toBe(200);
      },
    },
    {
      path: "/api/review (setMpPosition)",
      run: async () => {
        const cookie = await reviewerCookie();
        const mp = await seedMp(db);
        mockCounted.reset();
        const response = await handleReview(
          db,
          post(
            "/api/review",
            {
              action: "setMpPosition",
              mpId: mp.id,
              position: "for",
              date: "2026-11-02",
              sourceUrl: "https://example.test/za",
            },
            cookie,
          ),
        );
        expect(response.status).toBe(200);
      },
    },
    {
      path: "/api/review (recordLetter)",
      run: async () => {
        const cookie = await reviewerCookie();
        const members = [await seedMp(db), await seedMp(db)];
        mockCounted.reset();
        const response = await handleReview(
          db,
          post(
            "/api/review",
            { action: "recordLetter", mpIds: members.map((mp) => mp.id), date: "2026-11-03" },
            cookie,
          ),
        );
        expect(response.status).toBe(200);
      },
    },
  ];

  it.each(cases.map((c) => [c.path, c] as const))("%s", async (_path, testCase) => {
    expect(await measure(testCase)).toBeLessThanOrEqual(SUBREQUEST_BUDGET);
  });

  it("is this many, path by path (the audit; a change here is a change to think about)", () => {
    expect(counts).toEqual({
      "/ (home, housekeeping due)": 3,
      "/patot": 2,
      "/sojuznici": 2,
      "/pratenici": 1,
      "/index.md": 2,
      "/patot.md": 2,
      "/sojuznici.md": 2,
      "/pratenici.md": 1,
      "/llms-full.txt": 5,
      "/api/csv/pratenici": 1,
      "/potvrdi": 1,
      "/dobredojde": 1,
      "/odjavi": 1,
      "/pregled (signed in)": 6,
      "/api/health": 2,
      "/api/pledge (new address: email sent)": 4,
      "/api/pledge (pending address: email resent)": 4,
      "/api/pledge (confirmed address)": 4,
      "/api/potvrdi (first confirmation)": 1,
      "/api/potvrdi (first and repeated confirmation)": 3,
      "/api/odjavi (email sent)": 3,
      "/api/endorse": 2,
      "/api/review (login)": 4,
      "/api/review (decideEndorsement)": 4,
      "/api/review (setRoadmap)": 4,
      "/api/review (setMpPosition)": 4,
      "/api/review (recordLetter)": 4,
    });
  });
});
