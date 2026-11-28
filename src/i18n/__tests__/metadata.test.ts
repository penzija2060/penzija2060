import { must } from "@/test/must";

import { notFoundMetadata, pageMetadata, siteTitle } from "@/lib/metadata";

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

  it("adds a large card when there is an image", () => {
    const withImage = pageMetadata({
      language: "mk",
      path: "/",
      image: "https://penzija2060.expo.app/share/default.png",
    });
    expect(withImage.twitter?.card).toBe("summary_large_image");
    expect(pageMetadata({ language: "mk", path: "/" }).twitter?.card).toBe("summary");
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
