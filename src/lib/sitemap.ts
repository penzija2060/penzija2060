import { STEPS } from "@/features/recipe/data/steps";
import { languageCodes, type Language } from "@/i18n/languages";
import { localizedHref } from "@/i18n/route";

// Every public page, as its Macedonian path; each is listed in both languages. The private pages
// (/pregled, /potvrdi, /dobredojde, /odjavi) and /api/ are not here and robots.txt disallows them.
export const SITEMAP_PATHS: string[] = [
  "/",
  "/presmetaj",
  "/recept",
  ...STEPS.map((step) => `/recept/${step.n}`),
  "/patot",
  "/prasanja",
  "/sojuznici",
  "/pratenici",
  "/za-nas",
  "/izvori",
  "/privatnost",
];

const escapeXml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// An origin has no trailing slash (`new URL(…).origin`), but PUBLIC_ORIGIN is typed by hand.
const trimSlash = (origin: string) => origin.replace(/\/+$/, "");

// sitemap.xml: one `<url>` per path and language (40), each pointing at both versions and, as
// `x-default`, at the Macedonian one, so a search engine pairs them instead of guessing.
export function sitemapXml(origin: string): string {
  const base = trimSlash(origin);
  const address = (path: string, language: Language) =>
    escapeXml(`${base}${localizedHref(path, language)}`);

  const alternates = (path: string) =>
    [
      ...languageCodes.map(
        (code) => `<xhtml:link rel="alternate" hreflang="${code}" href="${address(path, code)}"/>`,
      ),
      `<xhtml:link rel="alternate" hreflang="x-default" href="${address(path, "mk")}"/>`,
    ].join("");

  const entries = SITEMAP_PATHS.flatMap((path) =>
    languageCodes.map(
      (language) => `<url><loc>${address(path, language)}</loc>${alternates(path)}</url>`,
    ),
  );

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
}

// Pages that hold a person's own data or act on a token: never indexed (their `generateMetadata`
// says so) and never cached (app.config.ts). robots.txt also keeps crawlers from asking.
const PRIVATE_PATHS = ["/pregled", "/potvrdi", "/dobredojde", "/odjavi"];

// robots.txt: everything is open except the private pages in both languages and the API, and the
// sitemap's address closes it.
export function robotsTxt(origin: string): string {
  return [
    "User-agent: *",
    ...PRIVATE_PATHS.flatMap((path) =>
      languageCodes.map((language) => `Disallow: ${localizedHref(path, language)}`),
    ),
    "Disallow: /api/",
    "",
    `Sitemap: ${trimSlash(origin)}/sitemap.xml`,
    "",
  ].join("\n");
}
