import { BOM, csvResponse, toCsv } from "../csv";

describe("toCsv", () => {
  it("quotes and starts with a byte-order mark", () => {
    expect(toCsv(["a", "b"], [['x,"y"', 3]])).toBe('\uFEFFa,b\r\n"x,""y""",3\r\n');
  });

  it("neutralises formulas in public files, but keeps numbers", () => {
    const csv = toCsv(["n"], [["=HYPERLINK(1)"], ["-5"], [-5], ["@x"]], {
      neutralizeFormulas: true,
    });
    expect(csv).toBe("\uFEFFn\r\n'=HYPERLINK(1)\r\n'-5\r\n-5\r\n'@x\r\n");
  });

  it("leaves formulas alone unless asked, and writes null as an empty cell", () => {
    expect(toCsv(["n", "m"], [["=1+1", null]])).toBe(`${BOM}n,m\r\n=1+1,\r\n`);
  });

  it("neutralises every character a spreadsheet reads as the start of a formula", () => {
    const starts = ["=", "+", "-", "@", "\t", "\r"];
    const csv = toCsv(
      ["n"],
      starts.map((start) => [`${start}x`]),
      { neutralizeFormulas: true },
    );
    // A cell holding a carriage return is quoted as well as neutralised.
    expect(csv).toBe(`${BOM}n\r\n'=x\r\n'+x\r\n'-x\r\n'@x\r\n'\tx\r\n"'\rx"\r\n`);
  });

  it("quotes a cell with a line break", () => {
    expect(toCsv(["n"], [["a\nb"]])).toBe(`${BOM}n\r\n"a\nb"\r\n`);
  });

  it("starts with the three bytes of a UTF-8 byte-order mark", () => {
    const bytes = new TextEncoder().encode(toCsv(["n"], []));

    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
  });
});

describe("csvResponse", () => {
  it("is a download of UTF-8 text, cached for five minutes", async () => {
    const response = csvResponse("pratenici-penzija-2060.csv", "x");

    expect(response.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(response.headers.get("Content-Disposition")).toBe(
      'attachment; filename="pratenici-penzija-2060.csv"',
    );
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=300");
    expect(await response.text()).toBe("x");
  });
});
