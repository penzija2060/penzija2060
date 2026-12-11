import { englishDocumentsOfFull, englishPartOfLlms, EN_MARKER } from "../markdown-split";

const doc = (title: string, path: string) =>
  `# ${title}\n\n> Brand · ${path} · updated · HTML: https://site.test${path}\n> Other: https://site.test/x.md\n\nBody`;

describe("englishPartOfLlms", () => {
  it("takes the English description and Pages, not the Macedonian part or the Full pointer", () => {
    const text = `# B\n\n> мк опис\n\n## Страници\n\n- мк\n\n${EN_MARKER}\n\n> English\n\n## Pages\n\n- en\n\n## Full\n\n- мк en`;
    const part = englishPartOfLlms(text);
    expect(part).toBe("> English\n\n## Pages\n\n- en");
  });

  it("is empty without the marker", () => {
    expect(englishPartOfLlms("# B\n\n> x")).toBe("");
  });
});

describe("englishDocumentsOfFull", () => {
  it("keeps the /en and /en/... documents and drops the Macedonian ones", () => {
    const text = [
      doc("Дома", "/"),
      doc("Рецепт", "/recept/3"),
      doc("Home", "/en"),
      doc("Step", "/en/recept/3"),
    ].join("\n\n---\n\n");
    expect(englishDocumentsOfFull(text).map((d) => d.split("\n")[0])).toEqual(["# Home", "# Step"]);
  });

  it("does not take a path that merely starts with en", () => {
    expect(englishDocumentsOfFull(doc("X", "/enigma"))).toEqual([]);
  });
});
