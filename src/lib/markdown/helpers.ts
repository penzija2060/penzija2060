import { sourceById } from "@/features/sources/data/sources";
import i18n from "@/i18n";
import { formatDate } from "@/i18n/format";
import type { Language } from "@/i18n/languages";
import { localizedHref } from "@/i18n/route";

// The translator for one language, without React: the same call the loaders and cards use.
export const translator = (language: Language) => i18n.getFixedT(language);

export const heading = (level: 1 | 2 | 3, text: string): string => `${"#".repeat(level)} ${text}`;

const cell = (text: string) => text.replace(/\r?\n/g, " ").replaceAll("|", "\\|");
const row = (cells: string[]) => `| ${cells.map(cell).join(" | ")} |`;

// A pipe table. With no header the header cells are empty (the facts table has none), which
// Markdown still needs to see a table.
export function table(rows: string[][], header?: string[]): string {
  const width = header?.length ?? Math.max(0, ...rows.map((cells) => cells.length));
  const head = header ?? Array.from({ length: width }, () => "");
  return [row(head), row(head.map(() => "---")).replaceAll(" ", ""), ...rows.map(row)].join("\n");
}

// The address of a page's Markdown twin: `/recept/3` is `/recept/3.md`, the home page is
// `/index.md` (and `/en/index.md`). A `#hash` stays after the suffix.
export function mdUrl(path: string, language: Language, origin: string): string {
  const [target = "", hash] = localizedHref(path, language).split("#");
  const base = target === "/" || target === "/en" ? `${target.replace(/\/$/, "")}/index` : target;
  return `${origin}${base}.md${hash === undefined ? "" : `#${hash}`}`;
}

// The address of the HTML page itself.
export const htmlUrl = (path: string, language: Language, origin: string): string =>
  `${origin}${localizedHref(path, language)}`;

export const link = (label: string, url: string): string => `[${label}](${url})`;

// Numbered notes, in the order the sources are first seen; an id the registry does not know is
// left out. Each line: title, publisher, when it was checked, address.
export function footnotes(
  sourceIds: string[],
  language: Language,
): { marks: Map<string, string>; block: string } {
  const t = translator(language);
  const marks = new Map<string, string>();
  const lines: string[] = [];
  for (const id of sourceIds) {
    const source = sourceById(id);
    if (source === undefined || marks.has(id)) continue;
    const mark = `[^${marks.size + 1}]`;
    marks.set(id, mark);
    const checked = t("common.checkedOn", { date: formatDate(source.checkedOn, language) });
    lines.push(
      `${mark}: ${source.title[language]}, ${source.publisher}, ${checked} · ${source.url}`,
    );
  }
  return { marks, block: lines.join("\n") };
}

// Collects the sources a page cites while it is written: `cite` returns the marks to put after a
// claim, `section` the closing list. The numbers are those `footnotes` gives for the same order.
export function citer(language: Language) {
  const order: string[] = [];
  return {
    cite(sourceIds: string[]): string {
      const marks: string[] = [];
      for (const id of sourceIds) {
        if (sourceById(id) === undefined) continue;
        if (!order.includes(id)) order.push(id);
        const mark = `[^${order.indexOf(id) + 1}]`;
        if (!marks.includes(mark)) marks.push(mark);
      }
      return marks.join("");
    },
    section(): string {
      const { block } = footnotes(order, language);
      return block === ""
        ? ""
        : `${heading(2, translator(language)("common.sources"))}\n\n${block}`;
    },
  };
}

export const OTHER_LANGUAGE: Record<Language, { to: Language; label: string }> = {
  mk: { to: "en", label: "English" },
  en: { to: "mk", label: "Македонски" },
};

// The page's title and the block under it: where it is, when it was updated, its HTML address and
// its twin in the other language.
export function frontMatter(args: {
  title: string;
  path: string;
  language: Language;
  origin: string;
  updated: string;
}): string {
  const { title, path, language, origin, updated } = args;
  const t = translator(language);
  const other = OTHER_LANGUAGE[language];
  const updatedText = t("common.updated", { date: formatDate(updated, language) }).replace(
    /\.$/,
    "",
  );
  return [
    heading(1, title),
    "",
    `> ${t("app.brand")} · ${localizedHref(path, language)} · ${updatedText} · HTML: ${htmlUrl(path, language, origin)}`,
    `> ${other.label}: ${mdUrl(path, other.to, origin)}`,
  ].join("\n");
}
