import type { Metadata } from "expo-server";

import { en } from "@/i18n/en";
import { defaultLanguage, type Language } from "@/i18n/languages";
import { mk } from "@/i18n/mk";
import { localizedHref } from "@/i18n/route";

const trees = { mk, en };
const openGraphLocales = { mk: "mk_MK", en: "en_US" } as const;

// "Step 3 — Пензија 2060", or the document title when the page has none of its own.
export function siteTitle(title?: string, language: Language = defaultLanguage) {
  const { app } = trees[language];
  return title ? `${title} — ${app.brand}` : app.documentTitle;
}

type PageMetadata = {
  language: Language;
  title?: string;
  description?: string;
  // Absolute URL of a 1200×630 card.
  image?: string;
};

function baseMetadata({ language, title, description, image }: PageMetadata): Metadata {
  const { app } = trees[language];
  const fullTitle = siteTitle(title, language);
  const text = description ?? app.description;
  return {
    title: fullTitle,
    description: text,
    openGraph: {
      title: fullTitle,
      description: text,
      siteName: app.brand,
      locale: openGraphLocales[language],
      type: "website",
      ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: fullTitle }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: fullTitle,
      description: text,
      ...(image ? { images: [image] } : {}),
    },
  };
}

// Server-rendered <head> for search engines and link previews, in the page's language, pointing
// at both language versions. `path` is the Macedonian path (`/recept/3`), with or without a
// language prefix. During client navigation each route sets the tab title with `DocumentTitle`.
export function pageMetadata({ path, ...page }: PageMetadata & { path: string }): Metadata {
  return {
    ...baseMetadata(page),
    alternates: {
      canonical: localizedHref(path, page.language),
      languages: { mk: localizedHref(path, "mk"), en: localizedHref(path, "en") },
    },
  };
}

// The default 1200×630 card (a pre-rendered PNG in public/share), as an absolute URL on
// the request's own origin. Without a request (the CLI pre-renders some paths with none) there is
// no origin to build it on, so the page goes without a card.
export function shareImage(language: Language, request?: { url: string }): string | undefined {
  if (!request) return undefined;
  return new URL(language === "en" ? "/share/og-en.png" : "/share/og.png", request.url).href;
}

// A detail page whose record does not exist, or the catch-all route. Expo answers every matched
// page route with HTTP 200 and offers loaders no way to change it, so the page tells search
// engines not to index it instead (what they need to treat it as "not found").
export const notFoundMetadata = (language: Language): Metadata => ({
  ...baseMetadata({ language, title: trees[language].notFound.title }),
  robots: { index: false, follow: false },
});
