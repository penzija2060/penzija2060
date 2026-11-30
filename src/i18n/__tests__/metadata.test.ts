import { must } from "@/test/must";

import { notFoundMetadata, pageMetadata, shareImage, siteTitle } from "@/lib/metadata";

const ORIGIN = "https://penzija2060.expo.app";

describe("siteTitle", () => {
  it("appends the brand to a page title", () => {
    expect(siteTitle("Step 3")).toBe("Step 3 — Пензија 2060");
  });

  it("falls back to the document title in the requested language", () => {
    expect(siteTitle()).toBe(siteTitle(undefined, "mk"));
    expect(siteTitle(undefined, "en")).not.toBe(siteTitle(undefined, "mk"));
    expect(siteTitle(undefined, "en")).toContain("Пензија 2060");
  });
});

describe("pageMetadata", () => {
  it("points an English page at both language versions", () => {
    const metadata = pageMetadata({ language: "en", path: "/recept/3", title: "Step 3" });
    const alternates = must(metadata.alternates, "alternates");

    expect(alternates.languages?.mk).toBe("/recept/3");
    expect(alternates.languages?.en).toBe("/en/recept/3");
    expect(alternates.canonical).toBe("/en/recept/3");
    expect(metadata.openGraph?.locale).toBe("en_US");
    expect(metadata.title).toBe(siteTitle("Step 3"));
  });

  it("describes a Macedonian page in Macedonian", () => {
    const metadata = pageMetadata({ language: "mk", path: "/", title: "Почетна" });
    const alternates = must(metadata.alternates, "alternates");

    expect(alternates.canonical).toBe("/");
    expect(alternates.languages?.en).toBe("/en");
    expect(metadata.openGraph?.locale).toBe("mk_MK");
  });

  it("points the Macedonian version out as the default, in both branches", () => {
    const relative = must(pageMetadata({ language: "en", path: "/recept/3" }).alternates);
    expect(relative.languages?.["x-default"]).toBe("/recept/3");
    const absolute = must(
      pageMetadata({ language: "en", path: "/recept/3", origin: ORIGIN }).alternates,
    );
    expect(absolute.languages?.["x-default"]).toBe(`${ORIGIN}/recept/3`);
  });
});

describe("pageMetadata with an origin", () => {
  it("makes the canonical address and both language versions absolute", () => {
    const metadata = pageMetadata({ language: "en", path: "/recept/3", origin: ORIGIN });
    const alternates = must(metadata.alternates, "alternates");

    expect(alternates.canonical).toBe(`${ORIGIN}/en/recept/3`);
    expect(alternates.languages).toEqual({
      mk: `${ORIGIN}/recept/3`,
      en: `${ORIGIN}/en/recept/3`,
      "x-default": `${ORIGIN}/recept/3`,
    });
  });

  it("makes the home page's addresses absolute too", () => {
    const alternates = must(pageMetadata({ language: "mk", path: "/", origin: ORIGIN }).alternates);
    expect(alternates.canonical).toBe(`${ORIGIN}/`);
    expect(alternates.languages?.en).toBe(`${ORIGIN}/en`);
  });

  it("puts the card on an absolute address, for Open Graph and for the large Twitter card", () => {
    const metadata = pageMetadata({
      language: "mk",
      path: "/recept/3",
      image: "/share/step-3.png",
      origin: ORIGIN,
    });

    expect(metadata.openGraph?.images).toEqual([
      { url: `${ORIGIN}/share/step-3.png`, width: 1200, height: 630, alt: metadata.title },
    ]);
    expect(metadata.twitter?.images).toEqual([`${ORIGIN}/share/step-3.png`]);
    expect(metadata.twitter?.card).toBe("summary_large_image");
  });

  it("builds on a local origin with a port", () => {
    const metadata = pageMetadata({
      language: "en",
      path: "/",
      image: shareImage("en"),
      origin: "http://localhost:8081",
    });
    expect(metadata.openGraph?.images).toEqual([
      expect.objectContaining({ url: "http://localhost:8081/share/og-en.png" }),
    ]);
  });
});

describe("pageMetadata without an origin", () => {
  it("keeps the addresses relative and emits no card: Open Graph needs absolute URLs", () => {
    const metadata = pageMetadata({
      language: "mk",
      path: "/recept/3",
      image: "/share/step-3.png",
    });

    expect(must(metadata.alternates).canonical).toBe("/recept/3");
    expect(metadata.openGraph?.images).toBeUndefined();
    expect(metadata.twitter?.images).toBeUndefined();
    expect(metadata.twitter?.card).toBe("summary");
  });
});

describe("shareImage", () => {
  it("is the default card of the language, as a site-relative path", () => {
    expect(shareImage("mk")).toBe("/share/og.png");
    expect(shareImage("en")).toBe("/share/og-en.png");
  });
});

describe("notFoundMetadata", () => {
  it("keeps the page out of search results, in the page's language", () => {
    const metadata = notFoundMetadata("en");

    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.openGraph?.locale).toBe("en_US");
    expect(metadata.alternates).toBeUndefined();
  });
});
