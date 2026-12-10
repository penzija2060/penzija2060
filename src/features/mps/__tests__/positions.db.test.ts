import { asc, eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { mpPositions, mps } from "@/db/schema";
import { RuleError } from "@/lib/rules";
import { seedMp } from "@/test/fixtures";
import { must } from "@/test/must";
import { testDb } from "@/test/pglite";

import { mpTally, mpsWithLatestPosition, recordLetter, setPosition } from "../repository.server";
import { tally } from "../utils/tally";

let db: AnyDb;
let close: () => Promise<void>;

beforeEach(async () => {
  ({ db, close } = await testDb());
});
afterEach(async () => {
  await close();
});

const SOURCE = "https://example.test/izjava";
const base = { recordedBy: "Рецензент" };
const rowsOf = (mpId: string) =>
  db.select().from(mpPositions).where(eq(mpPositions.mpId, mpId)).orderBy(asc(mpPositions.id));

describe("setPosition", () => {
  it("refuses a position that is not 'no reply' without a source", async () => {
    const mp = await seedMp(db);

    await expect(
      setPosition(db, { mpId: mp.id, position: "for", date: "2026-12-10", ...base }),
    ).rejects.toThrow(/source/);
    await expect(
      setPosition(db, {
        mpId: mp.id,
        position: "against",
        date: "2026-12-10",
        sourceUrl: "",
        ...base,
      }),
    ).rejects.toThrow(/source/);
    expect(await rowsOf(mp.id)).toHaveLength(0);
  });

  it("refuses a position that is not 'no reply' without a date", async () => {
    const mp = await seedMp(db);

    await expect(
      setPosition(db, { mpId: mp.id, position: "partial", date: null, sourceUrl: SOURCE, ...base }),
    ).rejects.toThrow(/date/);
    await expect(
      setPosition(db, {
        mpId: mp.id,
        position: "partial",
        date: "10.12.2026",
        sourceUrl: SOURCE,
        ...base,
      }),
    ).rejects.toThrow(/date/);
    await expect(
      setPosition(db, {
        mpId: mp.id,
        position: "partial",
        date: "2026-02-30",
        sourceUrl: SOURCE,
        ...base,
      }),
    ).rejects.toThrow(/date/);
    expect(await rowsOf(mp.id)).toHaveLength(0);
  });

  it("refuses a source that is not a web address: the page links it", async () => {
    const mp = await seedMp(db);

    await expect(
      setPosition(db, {
        mpId: mp.id,
        position: "for",
        date: "2026-12-10",
        sourceUrl: "javascript:alert(1)",
        ...base,
      }),
    ).rejects.toThrow(/source/);
  });

  it("records 'no reply' with no source and no date", async () => {
    const mp = await seedMp(db);

    await setPosition(db, { mpId: mp.id, position: "no_reply", date: null, ...base });

    expect(await rowsOf(mp.id)).toMatchObject([
      { position: "no_reply", date: null, sourceUrl: null, recordedBy: "Рецензент" },
    ]);
  });

  it("appends: the history stays, and the newer position is the one shown", async () => {
    const mp = await seedMp(db);

    await setPosition(db, {
      mpId: mp.id,
      position: "partial",
      date: "2026-12-05",
      sourceUrl: SOURCE,
      note: "прв одговор",
      ...base,
    });
    await setPosition(db, {
      mpId: mp.id,
      position: "for",
      date: "2026-12-12",
      sourceUrl: `${SOURCE}-2`,
      ...base,
    });

    const history = await rowsOf(mp.id);
    expect(history.map((row) => row.position)).toEqual(["partial", "for"]);
    expect(history[0]).toMatchObject({ note: "прв одговор", date: "2026-12-05" });

    const rows = await mpsWithLatestPosition(db);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: mp.id,
      position: "for",
      date: "2026-12-12",
      sourceUrl: `${SOURCE}-2`,
    });
  });

  it("refuses an unknown member and an inactive one", async () => {
    const gone = await seedMp(db, { active: false });

    await expect(
      setPosition(db, { mpId: "nobody", position: "no_reply", date: null, ...base }),
    ).rejects.toThrow(/member/);
    await expect(
      setPosition(db, { mpId: gone.id, position: "no_reply", date: null, ...base }),
    ).rejects.toThrow(/member/);
    expect(await rowsOf(gone.id)).toHaveLength(0);
  });
});

describe("mpsWithLatestPosition", () => {
  it("is every active member, 'no reply' with no date or source while there is no row", async () => {
    const mp = await seedMp(db, {
      name: "Име Едно",
      party: "Партија А",
      constituency: "ИЕ 4",
      email: "I.Edno@sobranie.mk",
    });

    expect(await mpsWithLatestPosition(db)).toEqual([
      {
        id: mp.id,
        name: "Име Едно",
        party: "Партија А",
        constituency: "ИЕ 4",
        email: "I.Edno@sobranie.mk",
        position: "no_reply",
      },
    ]);
  });

  it("leaves out a member who is no longer active, whatever their rows say", async () => {
    const active = await seedMp(db);
    const gone = await seedMp(db, { active: false });
    await setPosition(db, { mpId: active.id, position: "no_reply", date: null, ...base });
    await db.insert(mpPositions).values({ mpId: gone.id, position: "no_reply", recordedBy: "x" });

    expect((await mpsWithLatestPosition(db)).map((row) => row.id)).toEqual([active.id]);
  });

  it("takes the latest row by id, not by date: a later entry about an earlier statement counts", async () => {
    const mp = await seedMp(db);
    await setPosition(db, {
      mpId: mp.id,
      position: "for",
      date: "2026-12-20",
      sourceUrl: SOURCE,
      ...base,
    });
    // Entered second, about an earlier day: the table is append-only and the newest entry wins,
    // which is also how `mpTally` counts.
    await setPosition(db, {
      mpId: mp.id,
      position: "against",
      date: "2026-12-01",
      sourceUrl: SOURCE,
      ...base,
    });

    expect(must((await mpsWithLatestPosition(db))[0]).position).toBe("against");
  });

  it("reports the newest letter date over all of a member's rows, even when the latest row has none", async () => {
    const mp = await seedMp(db);
    await recordLetter(db, [mp.id], "2026-12-03", "Рецензент");
    await recordLetter(db, [mp.id], new Date("2026-12-17T00:00:00.000Z"), "Рецензент");
    await setPosition(db, {
      mpId: mp.id,
      position: "for",
      date: "2026-12-20",
      sourceUrl: SOURCE,
      ...base,
    });

    expect(await mpsWithLatestPosition(db)).toMatchObject([
      { position: "for", letterSentAt: "2026-12-17T00:00:00.000Z" },
    ]);
  });

  it("is ordered by party, then by name, in Macedonian", async () => {
    // Plain code-point order would put Ѓ and Ќ before everything else.
    await seedMp(db, { name: "Ќе Ќе", party: "Б" });
    await seedMp(db, { name: "Тони Тоски", party: "Б" });
    await seedMp(db, { name: "Ѓорѓи Ѓорѓиев", party: "Б" });
    await seedMp(db, { name: "Дарко Дарков", party: "Б" });
    await seedMp(db, { name: "Ана Аноска", party: "В" });
    await seedMp(db, { name: "Борис Борисов", party: "А" });

    expect((await mpsWithLatestPosition(db)).map((row) => `${row.party} ${row.name}`)).toEqual([
      "А Борис Борисов",
      "Б Дарко Дарков",
      "Б Ѓорѓи Ѓорѓиев",
      "Б Тони Тоски",
      "Б Ќе Ќе",
      "В Ана Аноска",
    ]);
  });

  it("is the shape a loader may return: no empty keys, only strings", async () => {
    const mp = await seedMp(db);
    await setPosition(db, {
      mpId: mp.id,
      position: "for",
      date: "2026-12-12",
      sourceUrl: SOURCE,
      ...base,
    });
    const [row] = await mpsWithLatestPosition(db);

    expect(JSON.parse(JSON.stringify(row))).toEqual(row);
    // The note and the reviewer are not a visitor's business.
    expect(Object.keys(must(row)).sort()).toEqual(
      ["constituency", "date", "email", "id", "name", "party", "position", "sourceUrl"].sort(),
    );
  });

  it("counts the way the home page's mpTally does", async () => {
    const a = await seedMp(db);
    const b = await seedMp(db);
    const c = await seedMp(db);
    await setPosition(db, {
      mpId: a.id,
      position: "for",
      date: "2026-12-01",
      sourceUrl: SOURCE,
      ...base,
    });
    await setPosition(db, {
      mpId: a.id,
      position: "against",
      date: "2026-12-02",
      sourceUrl: SOURCE,
      ...base,
    });
    await setPosition(db, {
      mpId: b.id,
      position: "partial",
      date: "2026-12-01",
      sourceUrl: SOURCE,
      ...base,
    });
    await setPosition(db, {
      mpId: b.id,
      position: "for",
      date: "2026-12-02",
      sourceUrl: SOURCE,
      ...base,
    });
    await setPosition(db, {
      mpId: c.id,
      position: "for",
      date: "2026-12-02",
      sourceUrl: SOURCE,
      ...base,
    });

    const counts = tally(await mpsWithLatestPosition(db));
    expect(counts.for).toBe((await mpTally(db)).for);
    expect(counts).toMatchObject({ for: 2, against: 1, total: 3 });
  });
});

describe("recordLetter", () => {
  it("appends one 'no reply' row per member with the date and who recorded it, and counts them", async () => {
    const a = await seedMp(db);
    const b = await seedMp(db);

    expect(await recordLetter(db, [a.id, b.id], "2026-12-03", "Рецензент")).toBe(2);

    for (const mp of [a, b]) {
      expect(await rowsOf(mp.id)).toMatchObject([
        { position: "no_reply", recordedBy: "Рецензент", sourceUrl: null, date: null },
      ]);
    }
    expect(must((await rowsOf(a.id))[0]).letterSentAt?.toISOString()).toBe(
      "2026-12-03T00:00:00.000Z",
    );
    expect(await mpsWithLatestPosition(db)).toMatchObject([
      { position: "no_reply", letterSentAt: "2026-12-03T00:00:00.000Z" },
      { position: "no_reply", letterSentAt: "2026-12-03T00:00:00.000Z" },
    ]);
  });

  it("does not turn an answer back into 'no reply': a member on record gets no row", async () => {
    const answered = await seedMp(db);
    const silent = await seedMp(db);
    await setPosition(db, {
      mpId: answered.id,
      position: "for",
      date: "2026-12-05",
      sourceUrl: SOURCE,
      ...base,
    });

    expect(await recordLetter(db, [answered.id, silent.id], "2026-12-10", "Рецензент")).toBe(1);

    expect(await rowsOf(answered.id)).toHaveLength(1);
    const latest = await mpsWithLatestPosition(db);
    expect(latest.find((row) => row.id === answered.id)?.position).toBe("for");
    expect(latest.find((row) => row.id === silent.id)?.letterSentAt).toBe(
      "2026-12-10T00:00:00.000Z",
    );
  });

  it("refuses an unknown or inactive member, and appends nothing for any", async () => {
    const mp = await seedMp(db);
    const gone = await seedMp(db, { active: false });

    await expect(recordLetter(db, [mp.id, "nobody"], "2026-12-03", "Рецензент")).rejects.toThrow(
      /member/,
    );
    await expect(recordLetter(db, [mp.id, gone.id], "2026-12-03", "Рецензент")).rejects.toThrow(
      /member/,
    );
    expect(await db.select().from(mpPositions)).toHaveLength(0);
  });

  it("refuses a date that is not a day", async () => {
    const mp = await seedMp(db);

    await expect(recordLetter(db, [mp.id], "03.12.2026", "Рецензент")).rejects.toThrow(/date/);
    await expect(recordLetter(db, [mp.id], new Date("nope"), "Рецензент")).rejects.toThrow(/date/);
  });

  it("is zero for nobody", async () => {
    expect(await recordLetter(db, [], "2026-12-03", "Рецензент")).toBe(0);
  });

  it("does not disturb the members table", async () => {
    const mp = await seedMp(db);
    await recordLetter(db, [mp.id], "2026-12-03", "Рецензент");

    expect(await db.select().from(mps)).toHaveLength(1);
  });
});

// What the review page shows a reviewer who breaks a rule is chosen by the error's code.
describe("the rules a reviewer can break have stable codes", () => {
  const codeOf = async (promise: Promise<unknown>) => {
    const error = await promise.then(
      () => null,
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(RuleError);
    return (error as RuleError).code;
  };

  it("setPosition: source_required, date_required, date_invalid, member_unknown", async () => {
    const mp = await seedMp(db);
    const given = { mpId: mp.id, ...base };

    expect(await codeOf(setPosition(db, { ...given, position: "for", date: "2026-12-10" }))).toBe(
      "source_required",
    );
    expect(
      await codeOf(
        setPosition(db, { ...given, position: "for", date: "10.12.2026", sourceUrl: SOURCE }),
      ),
    ).toBe("date_required");
    expect(
      await codeOf(setPosition(db, { ...given, position: "for", date: null, sourceUrl: SOURCE })),
    ).toBe("date_required");
    expect(
      await codeOf(setPosition(db, { ...given, position: "no_reply", date: "10.12.2026" })),
    ).toBe("date_invalid");
    expect(
      await codeOf(setPosition(db, { ...given, mpId: "nobody", position: "no_reply", date: null })),
    ).toBe("member_unknown");
  });

  it("recordLetter: date_invalid and member_unknown", async () => {
    const mp = await seedMp(db);

    expect(await codeOf(recordLetter(db, [mp.id], "03.12.2026", "Рецензент"))).toBe("date_invalid");
    expect(await codeOf(recordLetter(db, [mp.id, "nobody"], "2026-12-03", "Рецензент"))).toBe(
      "member_unknown",
    );
  });
});
