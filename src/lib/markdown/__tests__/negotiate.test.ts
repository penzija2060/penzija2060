import { isPublicPage, markdownHref, markdownPath, prefersMarkdown } from "../negotiate";

describe("prefersMarkdown", () => {
  it.each([
    ["text/html, text/markdown;q=0.9", false],
    ["text/markdown, */*;q=0.1", true],
    ["*/*", false],
    ["text/markdown;q=0", false],
    ["text/markdown;q=0, */*", false],
    // Equal q: the page, not the twin.
    ["text/markdown, text/html", false],
    // A malformed q reads as 1.
    ["text/markdown;q=abc", true],
    ["text/markdown;q=0.5, text/html;q=0.4", true],
    ["text/markdown", true],
    ["Text/Markdown ; Q=0.8, text/html;q=0.2", true],
    ["text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", false],
  ])("%s → %s", (accept, expected) => {
    expect(prefersMarkdown(accept)).toBe(expected);
  });

  it("is false without the header", () => {
    expect(prefersMarkdown(null)).toBe(false);
    expect(prefersMarkdown("")).toBe(false);
  });
});

describe("markdownPath", () => {
  it.each([
    ["/recept/3.md", { page: "/recept/3", language: "mk" }],
    ["/en/recept/3.md", { page: "/recept/3", language: "en" }],
    ["/index.md", { page: "/", language: "mk" }],
    ["/en/index.md", { page: "/", language: "en" }],
    ["/patot.md", { page: "/patot", language: "mk" }],
    ["/en/pregled.md", { page: "/pregled", language: "en" }],
  ])("%s", (pathname, expected) => {
    expect(markdownPath(pathname)).toEqual(expected);
  });

  it.each(["/recept/3", "/recept/3.md/", "/", "/.md", "/en.md", "/en"])(
    "%s has no twin address",
    (pathname) => {
      expect(markdownPath(pathname)).toBeNull();
    },
  );
});

describe("markdownHref", () => {
  it.each([
    ["/", "/index.md"],
    ["/en", "/en/index.md"],
    ["/en/", "/en/index.md"],
    ["/recept/3", "/recept/3.md"],
    ["/en/recept/3/", "/en/recept/3.md"],
  ])("%s → %s", (pathname, expected) => {
    expect(markdownHref(pathname)).toBe(expected);
  });

  it("round-trips through markdownPath", () => {
    expect(markdownPath(markdownHref("/en/patot"))).toEqual({ page: "/patot", language: "en" });
  });
});

describe("isPublicPage", () => {
  it.each(["/", "/recept", "/recept/1", "/recept/10", "/patot", "/privatnost"])("%s", (page) => {
    expect(isPublicPage(page)).toBe(true);
  });

  it.each([
    "/pregled",
    "/potvrdi",
    "/dobredojde",
    "/odjavi",
    "/recept/11",
    "/recept/0",
    "/api/health",
    "/nema",
  ])("%s is not", (page) => {
    expect(isPublicPage(page)).toBe(false);
  });
});
