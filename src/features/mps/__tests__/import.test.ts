import { must } from "@/test/must";

import { parseMpsCsv } from "../utils/csvParse";

const BOM = "\uFEFF";

describe("parseMpsCsv", () => {
  it("reads three rows with a byte-order mark and trims every field", () => {
    const rows = parseMpsCsv(
      `${BOM}id,name,party,constituency\r\n` +
        " a1 , Име Едно , Партија А , ИЕ 1 \r\n" +
        "a2,Име Две,Партија Б,ИЕ 2\r\n" +
        "a3,Име Три,Партија А,ИЕ 3\r\n",
    );

    expect(rows).toEqual([
      { id: "a1", name: "Име Едно", party: "Партија А", constituency: "ИЕ 1" },
      { id: "a2", name: "Име Две", party: "Партија Б", constituency: "ИЕ 2" },
      { id: "a3", name: "Име Три", party: "Партија А", constituency: "ИЕ 3" },
    ]);
  });

  it("reads a file with LF line ends and no final newline", () => {
    expect(parseMpsCsv("id,name,party,constituency\na1,Име,Партија,ИЕ 1")).toHaveLength(1);
  });

  it("takes an empty constituency as null: the source did not give it", () => {
    const [row] = parseMpsCsv("id,name,party,constituency\na1,Име,Партија,\n");

    expect(must(row).constituency).toBeNull();
  });

  it("reads quoted cells with a comma or an escaped quote", () => {
    const [row] = parseMpsCsv('id,name,party,constituency\na1,"Презиме, Име","Група ""А""",ИЕ 1\n');

    expect(must(row)).toMatchObject({ name: "Презиме, Име", party: 'Група "А"' });
  });

  it("is no rows for a header alone", () => {
    expect(parseMpsCsv("id,name,party,constituency\n")).toEqual([]);
  });

  it("skips blank lines", () => {
    expect(parseMpsCsv("id,name,party,constituency\n\na1,Име,Партија,ИЕ 1\n\n")).toHaveLength(1);
  });

  it("refuses another header, naming what it found", () => {
    expect(() => parseMpsCsv("id,name,group,constituency\n")).toThrow(/header/);
    expect(() => parseMpsCsv("")).toThrow(/header/);
  });

  it("refuses a row with the wrong number of cells, naming its line", () => {
    expect(() => parseMpsCsv("id,name,party,constituency\na1,Име,Партија\n")).toThrow(/line 2/);
  });

  it.each([
    ["id", ",Име,Партија,ИЕ 1"],
    ["name", "a1,,Партија,ИЕ 1"],
    ["party", "a1,Име,,ИЕ 1"],
  ])("refuses a row with no %s", (_field, line) => {
    expect(() => parseMpsCsv(`id,name,party,constituency\n${line}\n`)).toThrow(/line 2/);
  });

  it("refuses a repeated id: an upsert could not tell which row wins", () => {
    expect(() =>
      parseMpsCsv("id,name,party,constituency\na1,Име,Партија,ИЕ 1\na1,Друго,Партија,ИЕ 2\n"),
    ).toThrow(/line 3.*a1/);
  });
});
