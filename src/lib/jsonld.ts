import { FOUNDED, FOUNDER_NAME, LICENSE_URL } from "@/features/about/data/organisation";
import { faqAnswer, type FaqEntry } from "@/features/faq/data/faq";
import type { Step } from "@/features/recipe/data/types";
import { en } from "@/i18n/en";
import type { Language } from "@/i18n/languages";
import { mk } from "@/i18n/mk";
import { localizedHref } from "@/i18n/route";

export type JsonLdObject = Record<string, unknown>;

const CONTEXT = "https://schema.org";
const trees = { mk, en };
const absolute = (path: string, language: Language, origin: string) =>
  new URL(localizedHref(path, language), origin).href;

export function organization(origin: string, email?: string): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "Organization",
    name: mk.app.brand,
    url: origin,
    logo: new URL("/favicon-192.png", origin).href,
    foundingDate: FOUNDED,
    founder: { "@type": "Person", name: FOUNDER_NAME },
    ...(email ? { email } : {}),
  };
}

export function webSite(origin: string, language: Language): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "WebSite",
    name: mk.app.brand,
    url: origin,
    inLanguage: language,
  };
}

export function faqPage(entries: FaqEntry[], language: Language): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    inLanguage: language,
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question[language],
      acceptedAnswer: { "@type": "Answer", text: faqAnswer(entry, language) },
    })),
  };
}

export function article(
  step: Step,
  language: Language,
  origin: string,
  dateModified: string,
): JsonLdObject {
  const url = absolute(`/recept/${step.n}`, language, origin);
  return {
    "@context": CONTEXT,
    "@type": "Article",
    headline: step.title[language],
    description: step.definition[language],
    datePublished: FOUNDED,
    dateModified,
    inLanguage: language,
    isAccessibleForFree: true,
    license: LICENSE_URL,
    mainEntityOfPage: url,
    author: { "@type": "Organization", name: trees[language].app.brand, url: origin },
    publisher: { "@type": "Organization", name: trees[language].app.brand, url: origin },
  };
}

export function breadcrumbs(
  items: { name: string; path: string }[],
  origin: string,
  language: Language,
): JsonLdObject {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absolute(item.path, language, origin),
    })),
  };
}

// `<` is written as its unicode escape, so no content can close the script tag.
export function serializeJsonLd(data: JsonLdObject | JsonLdObject[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
