import { SITEMAP_PATHS, robotsTxt, sitemapXml } from "../sitemap";

const ORIGIN = "https://penzija2060.expo.app";

const count = (xml: string, tag: string) => xml.split(tag).length - 1;

describe("sitemapXml", () => {
  const xml = sitemapXml(ORIGIN);

  it("lists a step in both languages", () => {
    expect(xml).toContain("<loc>https://penzija2060.expo.app/recept/3</loc>");
    expect(xml).toContain("<loc>https://penzija2060.expo.app/en/recept/3</loc>");
  });

  it("has one entry per path and language, 40 in all", () => {
    expect(SITEMAP_PATHS).toHaveLength(20);
    expect(count(xml, "<url>")).toBe(40);
    expect(count(xml, "</url>")).toBe(40);
  });

  it("lists the questions page in both languages", () => {
    expect(xml).toContain("<loc>https://penzija2060.expo.app/prasanja</loc>");
    expect(xml).toContain("<loc>https://penzija2060.expo.app/en/prasanja</loc>");
  });

  it("lists the home page of each language", () => {
    expect(xml).toContain("<loc>https://penzija2060.expo.app/</loc>");
    expect(xml).toContain("<loc>https://penzija2060.expo.app/en</loc>");
  });

  it("points every entry at both language versions and at the Macedonian one by default", () => {
    // Three alternates in each of the 40 entries.
    expect(count(xml, '<xhtml:link rel="alternate"')).toBe(40 * 3);
    expect(count(xml, 'hreflang="mk"')).toBe(40);
    expect(count(xml, 'hreflang="en"')).toBe(40);
    expect(count(xml, 'hreflang="x-default"')).toBe(40);
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="en" href="https://penzija2060.expo.app/en/recept/3"/>',
    );
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="x-default" href="https://penzija2060.expo.app/recept/3"/>',
    );
  });

  it("declares the namespaces the alternates need", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
  });

  it("never lists a private page", () => {
    for (const path of ["/pregled", "/potvrdi", "/dobredojde", "/odjavi", "/api/"]) {
      expect(xml).not.toContain(path);
    }
  });

  it("builds on the origin it is given, without doubling a trailing slash", () => {
    expect(sitemapXml("http://localhost:8081/")).toContain(
      "<loc>http://localhost:8081/recept/3</loc>",
    );
  });

  it("escapes what XML reserves", () => {
    const escaped = sitemapXml("https://example.test/?a=1&b=2");
    expect(escaped).not.toContain("&b=2");
    expect(escaped).toContain("&amp;b=2");
  });
});

describe("robotsTxt", () => {
  const lines = robotsTxt(ORIGIN).split("\n");

  it("lets every crawler in and keeps it out of the private pages and the API", () => {
    expect(lines).toContain("User-agent: *");
    for (const path of ["/pregled", "/potvrdi", "/dobredojde", "/odjavi", "/api/"]) {
      expect(lines).toContain(`Disallow: ${path}`);
    }
  });

  it("keeps it out of the English twins of the private pages", () => {
    for (const path of ["/en/pregled", "/en/potvrdi", "/en/dobredojde", "/en/odjavi"]) {
      expect(lines).toContain(`Disallow: ${path}`);
    }
  });

  it("disallows nothing a visitor finds through the site", () => {
    const disallowed = lines.filter((line) => line.startsWith("Disallow:"));
    expect(disallowed).toHaveLength(9);
    expect(disallowed).not.toContain("Disallow: /");
  });

  it("ends with the address of the sitemap on the origin it is given", () => {
    expect(robotsTxt(ORIGIN).trimEnd().split("\n").at(-1)).toBe(
      "Sitemap: https://penzija2060.expo.app/sitemap.xml",
    );
    expect(robotsTxt("http://localhost:8081/")).toContain(
      "Sitemap: http://localhost:8081/sitemap.xml",
    );
  });
});
