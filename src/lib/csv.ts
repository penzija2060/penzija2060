// RFC 4180 CSV writer for the public downloads (`/api/csv/pratenici`), ported from Tenderko.
// Excel needs a UTF-8 byte-order mark to read Cyrillic correctly.

export const BOM = "\uFEFF";

const needsQuotes = /[",\r\n]/;
// Spreadsheet apps run cells that start with these as formulas ("CSV injection").
const formulaStart = /^[=+\-@\t\r]/;

type Cell = string | number | null;

const cell = (value: Cell, neutralizeFormulas: boolean) => {
  let text = value === null ? "" : String(value);
  if (neutralizeFormulas && typeof value === "string" && formulaStart.test(text)) text = `'${text}`;
  return needsQuotes.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

// `neutralizeFormulas` for files the public downloads: text from the sources is never a formula.
export function toCsv(header: string[], rows: Cell[][], { neutralizeFormulas = false } = {}) {
  return `${BOM}${[header, ...rows]
    .map((row) => row.map((value) => cell(value, neutralizeFormulas)).join(","))
    .join("\r\n")}\r\n`;
}

export const csvResponse = (filename: string, body: string) =>
  new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "public, max-age=300",
    },
  });
