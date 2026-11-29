import { slugify } from "../utils/slug";

describe("slugify", () => {
  it("transliterates Macedonian Cyrillic the way Tenderko does", () => {
    expect(slugify("Финанс Тинк")).toBe("finans-tink");
    expect(slugify("Жаба Шума Чаша Џем")).toBe("zhaba-shuma-chasha-dzhem");
    expect(slugify("Ѓорѓи Ќосе Љубов Њива Ѕвезда")).toBe("gjorgji-kjose-ljubov-njiva-dzvezda");
  });

  it("drops the quotes and punctuation of a name, keeping the words and numbers", () => {
    expect(slugify("Здружение „Пензионери 2060“")).toBe("zdruzhenie-penzioneri-2060");
    expect(slugify("  Институт, за: примери!  ")).toBe("institut-za-primeri");
    expect(slugify("O'Brien & Sons")).toBe("obrien-sons");
  });

  it("lower-cases Latin names and folds accents", () => {
    expect(slugify("Pension Watch")).toBe("pension-watch");
    expect(slugify("Café Économique")).toBe("cafe-economique");
  });

  it("collapses runs of separators and never starts or ends with a hyphen", () => {
    expect(slugify("--A -- B--")).toBe("a-b");
  });

  it("is empty when the name has nothing a slug can keep", () => {
    expect(slugify("„“ !?")).toBe("");
    expect(slugify("")).toBe("");
  });

  it("is at most 80 characters, cut at a word boundary", () => {
    const slug = slugify(
      "Здружение за долгорочна заштита на придонесите на работниците ".repeat(3),
    );
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith("-")).toBe(false);
    expect(slug.startsWith("zdruzhenie-za-dolgorochna")).toBe(true);
  });
});
