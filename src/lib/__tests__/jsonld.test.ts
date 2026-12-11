import { FOUNDED, FOUNDER_NAME, LICENSE_URL } from "@/features/about/data/organisation";
import { FAQ, faqAnswer } from "@/features/faq/data/faq";
import { stepByNumber } from "@/features/recipe/data/steps";

import { article, breadcrumbs, faqPage, organization, serializeJsonLd, webSite } from "../jsonld";
import { must } from "@/test/must";

const origin = "https://penzija2060.com";

describe("jsonld", () => {
  it("describes the organisation, with the email only when there is one", () => {
    const org = organization(origin, "zdravo@penzija2060.com");
    expect(org["@type"]).toBe("Organization");
    expect(org.url).toBe(origin);
    expect(String(org.logo)).toMatch(/\/favicon-192\.png$/);
    expect(org.foundingDate).toBe(FOUNDED);
    expect((org.founder as { name: string }).name).toBe(FOUNDER_NAME);
    expect(org.email).toBe("zdravo@penzija2060.com");
    expect("email" in organization(origin)).toBe(false);
    expect(webSite(origin, "en")["@type"]).toBe("WebSite");
    expect(webSite(origin, "mk").inLanguage).toBe("mk");
    expect(webSite(origin, "en").inLanguage).toBe("en");
  });

  it("states every question with its answer", () => {
    const page = faqPage(FAQ, "mk");
    const entities = page.mainEntity as { "@type": string; acceptedAnswer: { text: string } }[];
    expect(entities).toHaveLength(FAQ.length);
    entities.forEach((q, i) => {
      expect(q["@type"]).toBe("Question");
      expect(q.acceptedAnswer.text).toBe(faqAnswer(must(FAQ[i]), "mk"));
    });
  });

  it("describes a step as an article", () => {
    const step = must(stepByNumber(3));
    const a = article(step, "en", origin, "2026-12-10");
    expect(a["@type"]).toBe("Article");
    expect(a.headline).toBe(step.title.en);
    expect(a.datePublished).toBe(FOUNDED);
    expect(a.dateModified).toBe("2026-12-10");
    expect(a.inLanguage).toBe("en");
    expect((a.author as { "@type": string })["@type"]).toBe("Organization");
    expect(a.isAccessibleForFree).toBe(true);
    expect(a.license).toBe(LICENSE_URL);
    expect(String(a.mainEntityOfPage)).toMatch(/\/en\/recept\/3$/);
  });

  it("lists breadcrumbs with absolute, language-aware addresses", () => {
    const b = breadcrumbs(
      [
        { name: "Recipe", path: "/recept" },
        { name: "Step", path: "/recept/3" },
      ],
      origin,
      "en",
    );
    const items = b.itemListElement as { position: number; item: string }[];
    expect(items.map((i) => i.position)).toEqual([1, 2]);
    expect(items[1]?.item).toBe(`${origin}/en/recept/3`);
  });

  it("cannot be closed early by content", () => {
    const out = serializeJsonLd({ a: "</script><b>" });
    expect(out).not.toContain("</script>");
    expect(JSON.parse(out)).toEqual({ a: "</script><b>" });
  });
});
