import { toMpRows } from "../utils/rows";

const mp = (id: string, party = "Партија А", name = `Име ${id}`) => ({
  id,
  name,
  party,
  constituency: "ИЕ 1",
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
      { id: "a", name: "Име a", party: "Партија А", constituency: "ИЕ 1", position: "no_reply" },
    ]);
  });

  it("writes a missing constituency as an empty string, which the table shows as nothing", () => {
    expect(toMpRows([{ ...mp("a"), constituency: null }], [])[0]?.constituency).toBe("");
  });
});
