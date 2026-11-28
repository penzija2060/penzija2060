import { languageFromRequest, localizedHref, routeLanguage, stripLanguage } from "../route";

describe("routeLanguage", () => {
  it("reads English from /en and anything under it", () => {
    expect(routeLanguage("/en")).toBe("en");
    expect(routeLanguage("/en/")).toBe("en");
    expect(routeLanguage("/en/recept/3")).toBe("en");
  });

  it("reads Macedonian everywhere else", () => {
    expect(routeLanguage("/")).toBe("mk");
    expect(routeLanguage("/recept/3")).toBe("mk");
    expect(routeLanguage("/english")).toBe("mk");
  });
});

describe("stripLanguage", () => {
  it("removes the /en prefix", () => {
    expect(stripLanguage("/en/recept/3")).toBe("/recept/3");
    expect(stripLanguage("/en")).toBe("/");
  });

  it("leaves Macedonian paths alone", () => {
    expect(stripLanguage("/recept/3")).toBe("/recept/3");
    expect(stripLanguage("/")).toBe("/");
    expect(stripLanguage("/english")).toBe("/english");
  });
});

describe("localizedHref", () => {
  it("prefixes English paths with /en", () => {
    expect(localizedHref("/recept/3", "en")).toBe("/en/recept/3");
    expect(localizedHref("/", "en")).toBe("/en");
  });

  it("leaves Macedonian paths unprefixed", () => {
    expect(localizedHref("/x", "mk")).toBe("/x");
    expect(localizedHref("/", "mk")).toBe("/");
  });

  it("keeps the query and the hash", () => {
    expect(localizedHref("/presmetaj?vozrast=45#r", "en")).toBe("/en/presmetaj?vozrast=45#r");
    expect(localizedHref("/pratenici?partija=ВЛЕН", "en")).toBe("/en/pratenici?partija=ВЛЕН");
    expect(localizedHref("/?a=1", "en")).toBe("/en?a=1");
    expect(localizedHref("/presmetaj#pretpostavki", "mk")).toBe("/presmetaj#pretpostavki");
  });

  it("switches a path that already carries a language", () => {
    expect(localizedHref("/en/recept/3?x=1#y", "mk")).toBe("/recept/3?x=1#y");
    expect(localizedHref("/en/recept/3", "en")).toBe("/en/recept/3");
  });
});

describe("languageFromRequest", () => {
  it("reads the language from the request URL", () => {
    expect(languageFromRequest({ url: "https://penzija2060.expo.app/en/patot?x=1" })).toBe("en");
    expect(languageFromRequest({ url: "https://penzija2060.expo.app/patot" })).toBe("mk");
  });

  it("defaults to Macedonian when there is no request", () => {
    expect(languageFromRequest(undefined)).toBe("mk");
    expect(languageFromRequest()).toBe("mk");
  });
});
