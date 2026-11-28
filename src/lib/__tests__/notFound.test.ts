import { isStepPath } from "@/features/recipe/utils/stepPath";
import { lightTheme } from "@/theme/theme";

import { notFoundHtml } from "../notFoundHtml";

describe("isStepPath", () => {
  it("accepts a step in Macedonian and in English", () => {
    expect(isStepPath("/recept/3")).toEqual({ ok: true, n: 3, language: "mk" });
    expect(isStepPath("/en/recept/10")).toEqual({ ok: true, n: 10, language: "en" });
    expect(isStepPath("/recept/1")).toEqual({ ok: true, n: 1, language: "mk" });
  });

  it("accepts a trailing slash", () => {
    expect(isStepPath("/en/recept/10/")).toEqual({ ok: true, n: 10, language: "en" });
    expect(isStepPath("/recept/3/")).toEqual({ ok: true, n: 3, language: "mk" });
  });

  it("rejects a number outside 1 to 10, with the language of the prefix", () => {
    expect(isStepPath("/recept/0")).toEqual({ ok: false, language: "mk" });
    expect(isStepPath("/recept/11")).toEqual({ ok: false, language: "mk" });
    expect(isStepPath("/en/recept/11")).toEqual({ ok: false, language: "en" });
    expect(isStepPath("/en/recept/0")).toEqual({ ok: false, language: "en" });
  });

  it("rejects what is not a plain decimal number", () => {
    expect(isStepPath("/recept/abc")).toEqual({ ok: false, language: "mk" });
    expect(isStepPath("/recept/01")).toEqual({ ok: false, language: "mk" });
    expect(isStepPath("/en/recept/01")).toEqual({ ok: false, language: "en" });
    expect(isStepPath("/recept/3a")).toEqual({ ok: false, language: "mk" });
    expect(isStepPath("/recept/-3")).toEqual({ ok: false, language: "mk" });
    expect(isStepPath("/recept/1.5")).toEqual({ ok: false, language: "mk" });
    expect(isStepPath("/recept/3/extra")).toEqual({ ok: false, language: "mk" });
  });
});

describe("notFoundHtml", () => {
  it("is a self-contained page in the language it is asked for, with no script", () => {
    const html = notFoundHtml("en");
    expect(html).toContain('<html lang="en"');
    expect(html).not.toContain("<script");
    expect(html).toContain("Page not found");
    expect(html).toContain('href="/en"');
  });

  it("links home in Macedonian at the root", () => {
    const html = notFoundHtml("mk");
    expect(html).toContain('<html lang="mk"');
    expect(html).toContain("Страницата не е пронајдена");
    expect(html).toContain('href="/"');
  });

  it("takes its colours from the theme, not from literals of its own", () => {
    const html = notFoundHtml("mk");
    expect(html).toContain(lightTheme.colors.background);
    expect(html).toContain(lightTheme.colors.primary);
  });
});
