import { spyOnLocaleMethods } from "@/test/localeSpies";

import { toMpRows } from "../utils/rows";

const mp = (id: string, party = "Партија А", name = `Име ${id}`) => ({
  id,
  name,
  party,
  constituency: "ИЕ 1",
  email: `${id}@sobranie.mk` as string | null,
});

describe("toMpRows", () => {
  it("takes the row with the highest id as the latest, whatever the order they arrive in", () => {
    const rows = toMpRows(
      [mp("a")],
      [
        {
          id: 9,
          mpId: "a",
          position: "for",
          date: "2026-12-09",
          sourceUrl: "https://x.test/9",
          letterSentAt: null,
        },
        {
          id: 3,
          mpId: "a",
          position: "against",
          date: "2026-12-03",
          sourceUrl: "https://x.test/3",
          letterSentAt: null,
        },
      ],
    );

    expect(rows).toMatchObject([{ id: "a", position: "for", date: "2026-12-09" }]);
  });

  it("carries the address, and a member without one stays null", () => {
    const rows = toMpRows([mp("a"), { ...mp("b"), email: null }], []);

    expect(rows.find((row) => row.id === "a")?.email).toBe("a@sobranie.mk");
    expect(rows.find((row) => row.id === "b")?.email).toBeNull();
  });

  it("ignores rows of members it was not given", () => {
    expect(
      toMpRows(
        [mp("a")],
        [
          {
            id: 1,
            mpId: "b",
            position: "for",
            date: "2026-12-01",
            sourceUrl: "x",
            letterSentAt: null,
          },
        ],
      ),
    ).toEqual([
      {
        id: "a",
        name: "Име a",
        party: "Партија А",
        constituency: "ИЕ 1",
        email: "a@sobranie.mk",
        position: "no_reply",
      },
    ]);
  });

  it("writes a missing constituency as an empty string, which the table shows as nothing", () => {
    expect(toMpRows([{ ...mp("a"), constituency: null }], [])[0]?.constituency).toBe("");
  });
});

describe("the order of the rows", () => {
  it("is by party, then name, in the Macedonian alphabet: ѓ after д, ќ after т, case ignored", () => {
    const rows = toMpRows(
      [
        mp("1", "Тема", "Ќамил"),
        mp("2", "Тема", "Тамара"),
        mp("3", "Дом", "Ѓоко"),
        mp("4", "Дом", "дарко"),
        mp("5", "Ѓубре", "Ана"),
        mp("6", "Еден", "Ана"),
      ],
      [],
    );

    expect(rows.map((row) => row.id)).toEqual(["4", "3", "5", "6", "2", "1"]);
  });

  it("never asks the runtime's collation, which differs between the server and the browser", () => {
    const spies = spyOnLocaleMethods();
    toMpRows([mp("1", "Б", "б"), mp("2", "А", "а"), mp("3", "А", "Б")], []);

    expect(spies.length).toBeGreaterThan(0);
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });
});
