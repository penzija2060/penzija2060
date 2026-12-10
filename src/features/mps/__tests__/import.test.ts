import { must } from "@/test/must";

import { parseMpsCsv } from "../utils/csvParse";

const BOM = "\uFEFF";

describe("parseMpsCsv", () => {
  it("reads three rows with a byte-order mark and trims every field", () => {
    const rows = parseMpsCsv(
      `${BOM}id,name,party,constituency,email\r\n` +
        " a1 , Име Едно , Партија А , ИЕ 1 ,A.One@sobranie.mk\r\n" +
        "a2,Име Две,Партија Б,ИЕ 2,A.Two@sobranie.mk\r\n" +
        "a3,Име Три,Партија А,ИЕ 3,A.Three@sobranie.mk\r\n",
    );

    expect(rows).toEqual([
      {
        id: "a1",
        name: "Име Едно",
        party: "Партија А",
        constituency: "ИЕ 1",
        email: "A.One@sobranie.mk",
      },
      {
        id: "a2",
        name: "Име Две",
        party: "Партија Б",
        constituency: "ИЕ 2",
        email: "A.Two@sobranie.mk",
      },
      {
        id: "a3",
        name: "Име Три",
        party: "Партија А",
        constituency: "ИЕ 3",
        email: "A.Three@sobranie.mk",
      },
    ]);
  });

  it("reads a file with LF line ends and no final newline", () => {
    expect(
      parseMpsCsv("id,name,party,constituency,email\na1,Име,Партија,ИЕ 1,A.B@sobranie.mk"),
    ).toHaveLength(1);
  });

  it("takes an empty constituency as null: the source did not give it", () => {
    const [row] = parseMpsCsv(
      "id,name,party,constituency,email\na1,Име,Партија,,A.B@sobranie.mk\n",
    );

    expect(must(row).constituency).toBeNull();
  });

  it("reads quoted cells with a comma or an escaped quote", () => {
    const [row] = parseMpsCsv(
      'id,name,party,constituency,email\na1,"Презиме, Име","Група ""А""",ИЕ 1,A.B@sobranie.mk\n',
    );

    expect(must(row)).toMatchObject({ name: "Презиме, Име", party: 'Група "А"' });
  });

  it("is no rows for a header alone", () => {
    expect(parseMpsCsv("id,name,party,constituency,email\n")).toEqual([]);
  });

  it("skips blank lines", () => {
    expect(
      parseMpsCsv("id,name,party,constituency,email\n\na1,Име,Партија,ИЕ 1,A.B@sobranie.mk\n\n"),
    ).toHaveLength(1);
  });

  it("refuses another header, naming what it found", () => {
    expect(() => parseMpsCsv("id,name,group,constituency\n")).toThrow(/header/);
    expect(() => parseMpsCsv("")).toThrow(/header/);
  });

  it("refuses a row with the wrong number of cells, naming its line", () => {
    expect(() => parseMpsCsv("id,name,party,constituency,email\na1,Име,Партија,ИЕ 1\n")).toThrow(
      /line 2/,
    );
  });

  it.each([
    ["id", ",Име,Партија,ИЕ 1,A.B@sobranie.mk"],
    ["name", "a1,,Партија,ИЕ 1,A.B@sobranie.mk"],
    ["party", "a1,Име,,ИЕ 1,A.B@sobranie.mk"],
  ])("refuses a row with no %s", (_field, line) => {
    expect(() => parseMpsCsv(`id,name,party,constituency,email\n${line}\n`)).toThrow(/line 2/);
  });

  it("refuses a repeated id: an upsert could not tell which row wins", () => {
    expect(() =>
      parseMpsCsv(
        "id,name,party,constituency,email\na1,Име,Партија,ИЕ 1,A.B@sobranie.mk\na1,Друго,Партија,ИЕ 2,A.C@sobranie.mk\n",
      ),
    ).toThrow(/line 3.*a1/);
  });

  it("refuses a header without the email column", () => {
    expect(() => parseMpsCsv("id,name,party,constituency\n")).toThrow(/header/);
  });

  it.each([
    ["an address elsewhere", "name@gmail.com"],
    ["an empty address", ""],
    ["a leading space", " A.B@sobranie.mk"],
    ["a trailing space", "A.B@sobranie.mk "],
    ["a subdomain", "A.B@mail.sobranie.mk"],
  ])("refuses %s, naming the line, without trimming this column", (_name, email) => {
    const text = `id,name,party,constituency,email\na1,Име,Партија,ИЕ 1,"${email}"\n`;

    expect(() => parseMpsCsv(text)).toThrow(
      `mps csv: line 2: email must be an address at sobranie.mk, found "${email}"`,
    );
  });
});
