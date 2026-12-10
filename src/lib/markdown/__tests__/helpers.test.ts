import { sourceById } from "@/features/sources/data/sources";
import { must } from "@/test/must";

import { footnotes, frontMatter, heading, mdUrl, table } from "../helpers";

describe("markdown helpers", () => {
  it("writes headings of three levels", () => {
    expect(heading(1, "A")).toBe("# A");
    expect(heading(3, "B")).toBe("### B");
  });

  it("escapes pipes and flattens line breaks in a table", () => {
    expect(table([["a|b", "c\nd"]])).toContain("| a\\|b | c d |");
    expect(table([["x", "y"]], ["One", "Two"])).toBe("| One | Two |\n|---|---|\n| x | y |");
  });

  it("numbers footnotes in first-seen order, once per source", () => {
    const { marks, block } = footnotes(
      ["ujp-rates-2019", "financethink-ps61", "ujp-rates-2019"],
      "mk",
    );
    expect(marks.size).toBe(2);
    expect(marks.get("ujp-rates-2019")).toBe("[^1]");
    expect(marks.get("financethink-ps61")).toBe("[^2]");
    const lines = block.split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain(must(sourceById("ujp-rates-2019")).url);
    expect(lines[1]).toContain(must(sourceById("financethink-ps61")).url);
    expect(lines[0]).toMatch(/^\[\^1\]: /);
  });

  it("leaves out a source the registry does not know", () => {
    expect(footnotes(["nope"], "en")).toEqual({ marks: new Map(), block: "" });
  });

  it("addresses the twin of a page", () => {
    const origin = "https://example.test";
    expect(mdUrl("/recept/3", "mk", origin)).toBe(`${origin}/recept/3.md`);
    expect(mdUrl("/recept/3", "en", origin)).toBe(`${origin}/en/recept/3.md`);
    expect(mdUrl("/", "mk", origin)).toBe(`${origin}/index.md`);
    expect(mdUrl("/", "en", origin)).toBe(`${origin}/en/index.md`);
    expect(mdUrl("/za-nas#osnovachka", "en", origin)).toBe(`${origin}/en/za-nas.md#osnovachka`);
  });

  it("writes the block under the title", () => {
    const text = frontMatter({
      title: "Title",
      path: "/recept/3",
      language: "mk",
      origin: "https://example.test",
      updated: "2026-12-10",
    });
    expect(text).toBe(
      [
        "# Title",
        "",
        "> Пензија 2060 · /recept/3 · Ажурирано 10.12.2026 · HTML: https://example.test/recept/3",
        "> English: https://example.test/en/recept/3.md",
      ].join("\n"),
    );
    expect(
      frontMatter({
        title: "T",
        path: "/",
        language: "en",
        origin: "https://example.test",
        updated: "2026-12-10",
      }),
    ).toContain("> Македонски: https://example.test/index.md");
  });
});
