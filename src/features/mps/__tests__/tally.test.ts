import { spyOnLocaleMethods } from "@/test/localeSpies";

import type { MpRow, Position } from "../types";
import { parties, partyIn } from "../utils/parties";
import { lastLetter, onRecord, tally } from "../utils/tally";

const row = (position: Position, overrides: Partial<MpRow> = {}): MpRow => ({
  id: `mp-${Math.random()}`,
  name: "Име Презиме",
  party: "Партија А",
  constituency: "ИЕ 1",
  email: null,
  position,
  ...overrides,
});

describe("tally", () => {
  it("counts the four categories apart, and the total", () => {
    expect(tally([row("for"), row("partial"), row("no_reply"), row("no_reply")])).toEqual({
      for: 1,
      against: 0,
      partial: 1,
      noReply: 2,
      total: 4,
    });
  });

  it("never merges against with partial", () => {
    const counts = tally([row("against"), row("against"), row("partial")]);

    expect(counts.against).toBe(2);
    expect(counts.partial).toBe(1);
  });

  it("is all zeros for nobody", () => {
    expect(tally([])).toEqual({ for: 0, against: 0, partial: 0, noReply: 0, total: 0 });
  });

  it("sums to the total: every member is in exactly one category", () => {
    const counts = tally([row("for"), row("against"), row("partial"), row("no_reply")]);

    expect(counts.for + counts.against + counts.partial + counts.noReply).toBe(counts.total);
  });
});

describe("onRecord", () => {
  it("is everyone whose latest position is not 'no reply'", () => {
    const counts = tally([row("for"), row("against"), row("partial"), row("no_reply")]);

    expect(onRecord(counts)).toBe(3);
  });
});

describe("lastLetter", () => {
  it("is the newest letter date, or undefined while no letter has been sent", () => {
    expect(lastLetter([row("no_reply")])).toBeUndefined();
    expect(
      lastLetter([
        row("no_reply", { letterSentAt: "2026-12-03T00:00:00.000Z" }),
        row("for", { letterSentAt: "2026-12-10T00:00:00.000Z" }),
        row("no_reply"),
      ]),
    ).toBe("2026-12-10T00:00:00.000Z");
  });
});

describe("parties", () => {
  it("lists each once, alphabetical in Macedonian, never by size", () => {
    const rows = ["СДСМ", "ВЛЕН", "ВМРО-ДПМНЕ", "СДСМ", "СДСМ"].map((party) =>
      row("for", { party }),
    );

    expect(parties(rows)).toEqual(["ВЛЕН", "ВМРО-ДПМНЕ", "СДСМ"]);
  });

  it("puts ѓ after д and ќ after т, as Macedonian does (code-point order would put both first)", () => {
    const rows = ["Ќе", "Тема", "Уште", "Ѓубре", "Дом", "Еден"].map((party) =>
      row("for", { party }),
    );

    expect(parties(rows)).toEqual(["Дом", "Ѓубре", "Еден", "Тема", "Ќе", "Уште"]);
  });

  it("never asks the runtime's collation, which differs between the server and the browser", () => {
    const spies = spyOnLocaleMethods();
    parties(["Б", "А", "ѓ"].map((party) => row("for", { party })));

    expect(spies.length).toBeGreaterThan(0);
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it("is empty for nobody", () => {
    expect(parties([])).toEqual([]);
  });
});

describe("partyIn", () => {
  const rows = [row("for", { party: "ВЛЕН" }), row("for", { party: "Левица" })];

  it("keeps a party that is present and drops the rest", () => {
    expect(partyIn(rows, "ВЛЕН")).toBe("ВЛЕН");
    expect(partyIn(rows, "Непозната")).toBeNull();
    expect(partyIn(rows, "")).toBeNull();
    expect(partyIn(rows, null)).toBeNull();
    expect(partyIn(rows, undefined)).toBeNull();
  });
});
