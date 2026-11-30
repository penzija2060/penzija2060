import { eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { endorsements } from "@/db/schema";
import { RuleError } from "@/lib/rules";
import { seedEndorsement } from "@/test/fixtures";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { AGREEMENT_CONSENT_VERSION } from "../data/agreement";
import {
  approvedCount,
  approvedEndorsements,
  createEndorsement,
  decideEndorsement,
  pendingEndorsements,
  purgeStalePending,
} from "../repository.server";
import { REJECT_REASONS, type EndorsementInput } from "../types";

let db: AnyDb;
let close: () => Promise<void>;

// One database for the file (starting PGlite costs more than the tests do), emptied before each.
beforeAll(async () => {
  ({ db, close } = await testDb());
});
beforeEach(async () => {
  await db.delete(endorsements);
});
afterAll(async () => {
  await close();
});

const input = (overrides: Partial<EndorsementInput> = {}): EndorsementInput => ({
  kind: "organisation",
  name: "Здружение Пример",
  contactEmail: "contact@example.test",
  publishConsentVersion: AGREEMENT_CONSENT_VERSION,
  language: "mk",
  ...overrides,
});

const rowById = async (id: number) =>
  must((await db.select().from(endorsements).where(eq(endorsements.id, id)))[0], "the row");

const approve = (id: number, overrides: Partial<Parameters<typeof decideEndorsement>[1]> = {}) =>
  decideEndorsement(db, {
    id,
    decision: "approved",
    reviewer: "reviewer-1",
    verifiedHow: "official email 2026-12-03",
    ...overrides,
  });

describe("createEndorsement", () => {
  it("stores a pending endorsement and returns its id and slug", async () => {
    const created = await createEndorsement(
      db,
      input({
        title: "Здружение",
        website: "https://primer.example/",
        quote: "Пример на цитат.",
        contactEmail: "contact@example.test",
      }),
    );

    expect(created.slug).toBe("zdruzhenie-primer");
    expect(await rowById(created.id)).toMatchObject({
      kind: "organisation",
      name: "Здружение Пример",
      slug: "zdruzhenie-primer",
      title: "Здружение",
      website: "https://primer.example/",
      quote: "Пример на цитат.",
      contactEmail: "contact@example.test",
      publishConsentVersion: AGREEMENT_CONSENT_VERSION,
      status: "pending",
      reason: null,
      verifiedHow: null,
      verifiedBy: null,
      decidedAt: null,
    });
  });

  it("stores no title, website or quote as null, never as an empty string", async () => {
    const created = await createEndorsement(db, input({ title: "", website: "", quote: "" }));
    expect(await rowById(created.id)).toMatchObject({ title: null, website: null, quote: null });
  });

  it("gives the same name a suffix: x, x-2, x-3", async () => {
    const slugs = [];
    for (let i = 0; i < 3; i += 1) slugs.push((await createEndorsement(db, input())).slug);
    expect(slugs).toEqual(["zdruzhenie-primer", "zdruzhenie-primer-2", "zdruzhenie-primer-3"]);
  });

  it("also avoids the slug of an approved or rejected row, and of a different spelling", async () => {
    await seedEndorsement(db, { slug: "finans-tink", status: "approved" });
    await seedEndorsement(db, { slug: "finans-tink-2", status: "rejected" });
    const first = await createEndorsement(db, input({ name: "Финанс Тинк" }));
    const second = await createEndorsement(db, input({ name: "Finans Tink" }));
    expect([first.slug, second.slug]).toEqual(["finans-tink-3", "finans-tink-4"]);
  });

  it("keeps the numbering of a suffix that is not the next one (x-5 exists: x-2 is still free)", async () => {
    await seedEndorsement(db, { slug: "x-5" });
    await seedEndorsement(db, { slug: "x" });
    expect((await createEndorsement(db, input({ name: "X" }))).slug).toBe("x-2");
  });

  it("gives two simultaneous submissions of one name two different slugs", async () => {
    const created = await Promise.all(
      Array.from({ length: 6 }, () => createEndorsement(db, input())),
    );
    const slugs = created.map((row) => row.slug);

    expect(new Set(slugs).size).toBe(6);
    expect(slugs).toContain("zdruzhenie-primer");
    const stored = await db.select({ slug: endorsements.slug }).from(endorsements);
    expect(stored).toHaveLength(6);
  });

  it("falls back to a fixed slug for a name with nothing a slug can keep", async () => {
    expect((await createEndorsement(db, input({ name: "„“ !?" }))).slug).toBe("potpis");
    expect((await createEndorsement(db, input({ name: "„“ !?" }))).slug).toBe("potpis-2");
  });

  it("throws without the publish consent version, or with an old one, and stores nothing", async () => {
    for (const publishConsentVersion of ["", "2020-01-01"]) {
      await expect(createEndorsement(db, input({ publishConsentVersion }))).rejects.toThrow(
        /consent/i,
      );
    }
    const { publishConsentVersion: _version, ...withoutVersion } = input();
    await expect(
      createEndorsement(db, withoutVersion as unknown as EndorsementInput),
    ).rejects.toThrow(/consent/i);
    expect(await db.select().from(endorsements)).toHaveLength(0);
  });

  it("does not put the name or the address in the error it throws", async () => {
    const error = await createEndorsement(
      db,
      input({ name: "Тајно Име", contactEmail: "tajna@example.test", publishConsentVersion: "" }),
    ).catch((caught: unknown) => caught);

    expect(String(error)).not.toContain("Тајно");
    expect(String(error)).not.toContain("tajna@");
  });
});

describe("approvedEndorsements", () => {
  it("is empty until an endorsement is approved with the way it was verified", async () => {
    const created = await createEndorsement(db, input());
    expect(await approvedEndorsements(db, "organisation")).toEqual([]);

    await expect(approve(created.id, { verifiedHow: undefined })).rejects.toThrow(/verified/i);
    expect(await approvedEndorsements(db, "organisation")).toEqual([]);

    await approve(created.id);
    expect(await approvedEndorsements(db, "organisation")).toHaveLength(1);
  });

  it("lists the public fields only, in the order they signed, and never a pending or rejected row", async () => {
    const later = await seedEndorsement(db, {
      name: "Втора",
      slug: "vtora",
      status: "approved",
      signedAt: new Date("2026-12-05T10:00:00.000Z"),
      title: "Сектор",
      website: "https://vtora.example/",
      quote: "Цитат",
    });
    await seedEndorsement(db, {
      name: "Прва",
      slug: "prva",
      status: "approved",
      signedAt: new Date("2026-12-01T10:00:00.000Z"),
      contactEmail: "prva-contact@example.test",
      reason: "internal",
      verifiedBy: "reviewer-1",
      verifiedHow: "official email",
    });
    await seedEndorsement(db, { name: "На чекање", slug: "na-cekanje" });
    await seedEndorsement(db, { name: "Одбиена", slug: "odbiena", status: "rejected" });
    await seedEndorsement(db, { name: "Лице", slug: "lice", kind: "person", status: "approved" });

    const list = await approvedEndorsements(db, "organisation");

    expect(list).toEqual([
      { slug: "prva", name: "Прва", signedAt: "2026-12-01T10:00:00.000Z" },
      {
        slug: "vtora",
        name: "Втора",
        title: "Сектор",
        website: "https://vtora.example/",
        quote: "Цитат",
        signedAt: "2026-12-05T10:00:00.000Z",
      },
    ]);
    expect(later.id).toBeGreaterThan(0);
    const text = JSON.stringify(list);
    for (const secret of ["contact@", "prva-contact", "internal", "reviewer-1", "official email"]) {
      expect(text).not.toContain(secret);
    }
    expect((await approvedEndorsements(db, "person")).map((row) => row.slug)).toEqual(["lice"]);
  });

  it("agrees with the public count", async () => {
    await seedEndorsement(db, { status: "approved" });
    await seedEndorsement(db, { status: "approved" });
    await seedEndorsement(db);
    expect((await approvedEndorsements(db, "organisation")).length).toBe(
      await approvedCount(db, "organisation"),
    );
  });
});

describe("pendingEndorsements", () => {
  it("lists the pending rows in full, oldest first, and no decided one", async () => {
    const first = await createEndorsement(
      db,
      input({ name: "Прва", contactEmail: "a@example.test" }),
    );
    const second = await createEndorsement(db, input({ name: "Втора", kind: "person" }));
    const decided = await createEndorsement(db, input({ name: "Одлучена" }));
    await decideEndorsement(db, {
      id: decided.id,
      decision: "rejected",
      reviewer: "reviewer-1",
      reason: "duplicate",
    });

    const rows = await pendingEndorsements(db);

    expect(rows.map((row) => row.id)).toEqual([first.id, second.id]);
    expect(rows[0]).toMatchObject({ contactEmail: "a@example.test", status: "pending" });
  });
});

describe("decideEndorsement", () => {
  it("approves with the way it was verified, who did it and when", async () => {
    const created = await createEndorsement(db, input());
    const before = Date.now();

    await approve(created.id, { verifiedHow: "  public statement https://primer.example/x  " });

    const row = await rowById(created.id);
    expect(row).toMatchObject({
      status: "approved",
      verifiedHow: "public statement https://primer.example/x",
      verifiedBy: "reviewer-1",
      reason: null,
    });
    expect(must(row.decidedAt).getTime()).toBeGreaterThanOrEqual(before - 5000);
    expect(must(row.decidedAt).getTime()).toBeLessThanOrEqual(Date.now() + 5000);
  });

  it("rejects with a reason, and records who did it", async () => {
    const created = await createEndorsement(db, input());

    await decideEndorsement(db, {
      id: created.id,
      decision: "rejected",
      reviewer: "reviewer-2",
      reason: "unverified",
    });

    expect(await rowById(created.id)).toMatchObject({
      status: "rejected",
      reason: "unverified",
      verifiedBy: "reviewer-2",
      verifiedHow: null,
    });
    expect(await approvedEndorsements(db, "organisation")).toEqual([]);
  });

  it("on rejection removes the address, title, website, quote and logo, and keeps the record", async () => {
    const created = await createEndorsement(
      db,
      input({
        name: "Здружение Пример",
        title: "Здружение",
        website: "https://primer.example/",
        quote: "Една реченица.",
        contactEmail: "contact@example.test",
      }),
    );
    await db
      .update(endorsements)
      .set({ logoKey: "logos/primer.png" })
      .where(eq(endorsements.id, created.id));
    const before = await rowById(created.id);

    await decideEndorsement(db, {
      id: created.id,
      decision: "rejected",
      reviewer: "reviewer-2",
      reason: "unverified",
    });

    const row = await rowById(created.id);
    expect(row).toMatchObject({
      contactEmail: null,
      title: null,
      website: null,
      quote: null,
      logoKey: null,
      // What stays: who and what, why, by whom, and when.
      name: "Здружение Пример",
      slug: before.slug,
      kind: "organisation",
      status: "rejected",
      reason: "unverified",
      verifiedBy: "reviewer-2",
      verifiedHow: null,
      publishConsentVersion: AGREEMENT_CONSENT_VERSION,
    });
    expect(row.signedAt).toEqual(before.signedAt);
    expect(row.createdAt).toEqual(before.createdAt);
    expect(row.decidedAt).not.toBeNull();
  });

  it("on approval keeps every field it was signed with", async () => {
    const created = await createEndorsement(
      db,
      input({ title: "Здружение", website: "https://primer.example/", quote: "Цитат" }),
    );

    await approve(created.id);

    expect(await rowById(created.id)).toMatchObject({
      contactEmail: "contact@example.test",
      title: "Здружение",
      website: "https://primer.example/",
      quote: "Цитат",
    });
  });

  it("refuses to approve without a way it was verified (empty counts as none)", async () => {
    const created = await createEndorsement(db, input());
    for (const verifiedHow of [undefined, "", "   "]) {
      await expect(approve(created.id, { verifiedHow })).rejects.toThrow(/verified/i);
    }
    expect((await rowById(created.id)).status).toBe("pending");
  });

  it("refuses to reject without a reason, or with one that is not on the list", async () => {
    const created = await createEndorsement(db, input());
    for (const reason of [undefined, "", "because", "PARTY"]) {
      await expect(
        decideEndorsement(db, { id: created.id, decision: "rejected", reviewer: "r", reason }),
      ).rejects.toThrow(/reason/i);
    }
    expect((await rowById(created.id)).status).toBe("pending");
    expect(REJECT_REASONS).toEqual(["party", "unverified", "duplicate", "other"]);
  });

  it("refuses an empty reviewer", async () => {
    const created = await createEndorsement(db, input());
    await expect(approve(created.id, { reviewer: " " })).rejects.toThrow(/reviewer/i);
  });

  it.each(["Партија за пензионери", "Pensioners Party", "Сојуз на партии за пензии"])(
    "never approves an organisation named %j; it can only be rejected as a party",
    async (name) => {
      const created = await createEndorsement(db, input({ name }));

      await expect(approve(created.id)).rejects.toThrow(/party/i);
      for (const reason of ["unverified", "duplicate", "other"]) {
        await expect(
          decideEndorsement(db, { id: created.id, decision: "rejected", reviewer: "r", reason }),
        ).rejects.toThrow(/party/i);
      }
      expect((await rowById(created.id)).status).toBe("pending");

      await decideEndorsement(db, {
        id: created.id,
        decision: "rejected",
        reviewer: "reviewer-1",
        reason: "party",
      });
      expect(await rowById(created.id)).toMatchObject({ status: "rejected", reason: "party" });
    },
  );

  it.each(["organisation", "person"] as const)(
    "never approves a %s named like a political party either: no party appears anywhere on the page",
    async (kind) => {
      const created = await createEndorsement(db, input({ kind, name: "Партија за пензионери" }));

      await expect(approve(created.id)).rejects.toThrow(/party/i);
      await expect(
        decideEndorsement(db, {
          id: created.id,
          decision: "rejected",
          reviewer: "r",
          reason: "unverified",
        }),
      ).rejects.toThrow(/party/i);
      expect((await rowById(created.id)).status).toBe("pending");
      expect(await approvedEndorsements(db, kind)).toEqual([]);

      await decideEndorsement(db, {
        id: created.id,
        decision: "rejected",
        reviewer: "reviewer-1",
        reason: "party",
      });
      expect(await rowById(created.id)).toMatchObject({ status: "rejected", reason: "party" });
    },
  );

  it("throws for an unknown id", async () => {
    await expect(approve(9999)).rejects.toThrow(/not found/i);
  });

  it("throws for a row that is already decided, whichever way, and leaves it as it was", async () => {
    const approved = await createEndorsement(db, input({ name: "Една" }));
    await approve(approved.id);
    const rejected = await createEndorsement(db, input({ name: "Друга" }));
    await decideEndorsement(db, {
      id: rejected.id,
      decision: "rejected",
      reviewer: "reviewer-1",
      reason: "other",
    });

    await expect(approve(approved.id, { verifiedHow: "changed" })).rejects.toThrow(/decided/i);
    await expect(
      decideEndorsement(db, {
        id: approved.id,
        decision: "rejected",
        reviewer: "r",
        reason: "other",
      }),
    ).rejects.toThrow(/decided/i);
    await expect(approve(rejected.id)).rejects.toThrow(/decided/i);

    expect(await rowById(approved.id)).toMatchObject({
      status: "approved",
      verifiedHow: "official email 2026-12-03",
    });
    expect(await rowById(rejected.id)).toMatchObject({ status: "rejected", reason: "other" });
  });

  it("lets only one of two simultaneous decisions through", async () => {
    const created = await createEndorsement(db, input());
    const results = await Promise.allSettled([
      approve(created.id, { verifiedHow: "first" }),
      approve(created.id, { verifiedHow: "second" }),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  });
});

describe("decideEndorsement: every rule a reviewer can break has a stable code", () => {
  const codeOf = async (promise: Promise<unknown>) => {
    const error = await promise.then(
      () => null,
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(RuleError);
    return (error as RuleError).code;
  };

  it("names verified_how_required, reason_required, decision_invalid, not_found, already_decided", async () => {
    const created = await createEndorsement(db, input());

    expect(await codeOf(approve(created.id, { verifiedHow: " " }))).toBe("verified_how_required");
    expect(
      await codeOf(
        decideEndorsement(db, { id: created.id, decision: "rejected", reviewer: "r", reason: "x" }),
      ),
    ).toBe("reason_required");
    expect(
      await codeOf(
        decideEndorsement(db, {
          id: created.id,
          decision: "maybe" as "approved",
          reviewer: "r",
        }),
      ),
    ).toBe("decision_invalid");
    expect(await codeOf(approve(9999))).toBe("not_found");
    await approve(created.id);
    expect(await codeOf(approve(created.id))).toBe("already_decided");
  });

  it("names party_rejected_only and party_reason for a party", async () => {
    const created = await createEndorsement(db, input({ name: "Партија за пензионери" }));

    expect(await codeOf(approve(created.id))).toBe("party_rejected_only");
    expect(
      await codeOf(
        decideEndorsement(db, {
          id: created.id,
          decision: "rejected",
          reviewer: "r",
          reason: "duplicate",
        }),
      ),
    ).toBe("party_reason");
  });

  it("keeps the empty reviewer a plain Error: that is a bug of the caller, not of a reviewer", async () => {
    const created = await createEndorsement(db, input());
    const error = await approve(created.id, { reviewer: " " }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(RuleError);
  });
});

describe("purgeStalePending", () => {
  const now = new Date("2026-12-31T12:00:00.000Z");
  const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  it("deletes pending rows created before the last 30 days, and says how many", async () => {
    await seedEndorsement(db, { slug: "a", createdAt: daysAgo(31) });
    await seedEndorsement(db, { slug: "b", createdAt: daysAgo(90) });
    await seedEndorsement(db, { slug: "c", createdAt: daysAgo(29) });
    await seedEndorsement(db, { slug: "d", createdAt: daysAgo(90), status: "rejected" });

    expect(await purgeStalePending(db, now)).toBe(2);

    expect((await db.select().from(endorsements)).map((row) => row.slug).sort()).toEqual([
      "c",
      "d",
    ]);
  });
});
