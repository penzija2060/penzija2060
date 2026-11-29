import type { ImmutableRequest } from "expo-server";

import type { AnyDb } from "@/db/atomic.server";
import { seedEndorsement } from "@/test/fixtures";
import { testDb } from "@/test/pglite";

import { createEndorsement, decideEndorsement } from "../repository.server";
import { AGREEMENT_CONSENT_VERSION } from "../data/agreement";
import { alliesLoader } from "../loader";

// `mock` in the name lets the `jest.mock` factory below read it when the loader asks for the database.
let mockDb: AnyDb;
let close: () => Promise<void>;

jest.mock("@/lib/env.server", () => ({
  ...jest.requireActual("@/lib/env.server"),
  requireDb: () => mockDb,
}));

const ORIGINAL_ENV = process.env;
const request = { url: "https://site.test/en/sojuznici" } as ImmutableRequest;

beforeAll(async () => {
  ({ db: mockDb, close } = await testDb());
});
afterAll(async () => {
  await close();
});
beforeEach(() => {
  // A configured database: not sample mode.
  process.env = { ...ORIGINAL_ENV, NODE_ENV: "test", DATABASE_URL: "postgres://x:y@db.test/z" };
  delete process.env.SAMPLE_DATA;
});
afterEach(() => {
  process.env = ORIGINAL_ENV;
});

describe("alliesLoader against the database", () => {
  it("lists the approved organisations and experts, and nothing from a pending or rejected row", async () => {
    const approved = await seedEndorsement(mockDb, {
      name: "Одобрена",
      slug: "odobrena",
      status: "approved",
      contactEmail: "secret-contact@example.test",
      verifiedHow: "official email",
      verifiedBy: "reviewer-1",
      reason: "internal note",
    });
    await seedEndorsement(mockDb, {
      name: "Лице",
      slug: "lice",
      kind: "person",
      status: "approved",
      title: "економист",
    });
    await seedEndorsement(mockDb, { name: "На чекање", slug: "na-cekanje" });
    await seedEndorsement(mockDb, { name: "Одбиена", slug: "odbiena", status: "rejected" });

    const data = await alliesLoader(request, {});

    expect(data).toMatchObject({ language: "en", isSample: false });
    expect(data.organisations.map((row) => row.slug)).toEqual(["odobrena"]);
    expect(data.experts).toEqual([expect.objectContaining({ slug: "lice", title: "економист" })]);
    const text = JSON.stringify(data);
    for (const secret of [
      "secret-contact",
      "official email",
      "reviewer-1",
      "internal note",
      "na-cekanje",
      "odbiena",
    ]) {
      expect(text).not.toContain(secret);
    }
    expect(approved.id).toBeGreaterThan(0);
  });

  it("shows a submission only once it has been approved with a recorded verification", async () => {
    const created = await createEndorsement(mockDb, {
      kind: "organisation",
      name: "Нов Потпис",
      contactEmail: "novo@example.test",
      publishConsentVersion: AGREEMENT_CONSENT_VERSION,
      language: "mk",
    });
    expect((await alliesLoader(request, {})).organisations.map((row) => row.slug)).not.toContain(
      created.slug,
    );

    await decideEndorsement(mockDb, {
      id: created.id,
      decision: "approved",
      reviewer: "reviewer-1",
      verifiedHow: "official email 2026-12-03",
    });

    expect((await alliesLoader(request, {})).organisations.map((row) => row.slug)).toContain(
      created.slug,
    );
  });
});
