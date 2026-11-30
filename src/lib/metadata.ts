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
  // Site-relative path of a 1200×630 card (`/share/step-3.png`). Open Graph wants an absolute URL,
  // so the card is emitted only together with an `origin`.
  image?: string;
  // The site's origin (`https://penzija2060.expo.app`), from `publicSiteOrigin` in
  // lib/origin.server.ts, which a route calls in `generateMetadata` (this module is also in the
  // client bundle and takes no server import). Without it there is nothing to build absolute
  // addresses on: the canonical and language links stay relative and there is no card.
  origin?: string;
};

// A site-relative path as an absolute address on `origin`, or as it is when there is no origin.
const absolute = (path: string, origin?: string) => (origin ? new URL(path, origin).href : path);

function baseMetadata({ language, title, description, image, origin }: PageMetadata): Metadata {
  const { app } = trees[language];
  const fullTitle = siteTitle(title, language);
  const text = description ?? app.description;
  const imageUrl = image && origin ? absolute(image, origin) : undefined;
  return {
    title: fullTitle,
    description: text,
    openGraph: {
      title: fullTitle,
      description: text,
      siteName: app.brand,
      locale: openGraphLocales[language],
      type: "website",
      ...(imageUrl
        ? { images: [{ url: imageUrl, width: 1200, height: 630, alt: fullTitle }] }
        : {}),
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title: fullTitle,
      description: text,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

// Server-rendered <head> for search engines and link previews, in the page's language, pointing
// at both language versions (`x-default` is the Macedonian one). `path` is the Macedonian path
// (`/recept/3`), with or without a language prefix. During client navigation each route sets the
// tab title with `DocumentTitle`.
export function pageMetadata({ path, ...page }: PageMetadata & { path: string }): Metadata {
  const { origin } = page;
  return {
    ...baseMetadata(page),
    alternates: {
      canonical: absolute(localizedHref(path, page.language), origin),
      languages: {
        mk: absolute(localizedHref(path, "mk"), origin),
        en: absolute(localizedHref(path, "en"), origin),
        "x-default": absolute(localizedHref(path, defaultLanguage), origin),
      },
    },
  };
}

// The default 1200×630 card of a language (a pre-rendered PNG in public/share), as a site-relative
// path for `pageMetadata`'s `image`.
export const shareImage = (language: Language) =>
  language === "en" ? "/share/og-en.png" : "/share/og.png";

// A detail page whose record does not exist, or the catch-all route. Expo answers every matched
// page route with HTTP 200 and offers loaders no way to change it, so the page tells search
// engines not to index it instead (what they need to treat it as "not found").
export const notFoundMetadata = (language: Language): Metadata => ({
  ...baseMetadata({ language, title: trees[language].notFound.title }),
  robots: { index: false, follow: false },
});
