import { defaultLanguage, type Language } from "./languages";

// The URL is the language: Macedonian at the root, English under /en (same slugs).
const ENGLISH_ROOT = "/en";

export function routeLanguage(pathname: string): Language {
  return pathname === ENGLISH_ROOT || pathname.startsWith(`${ENGLISH_ROOT}/`)
    ? "en"
    : defaultLanguage;
}

// `/en/recept/3` → `/recept/3`, `/en` → `/`. Takes a pathname, not a path with a query or hash.
export function stripLanguage(pathname: string): string {
  if (routeLanguage(pathname) !== "en") return pathname;
  return pathname.slice(ENGLISH_ROOT.length) || "/";
}

// The same page in `language`. A `?query` and a `#hash` come along unchanged, and a path that
// already carries a language is switched rather than prefixed twice.
export function localizedHref(path: string, language: Language): string {
  const cut = path.search(/[?#]/);
  const pathname = cut === -1 ? path : path.slice(0, cut);
  const suffix = cut === -1 ? "" : path.slice(cut);
  const base = stripLanguage(pathname || "/");
  if (language === defaultLanguage) return `${base}${suffix}`;
  return `${base === "/" ? ENGLISH_ROOT : `${ENGLISH_ROOT}${base}`}${suffix}`;
}

// For `generateMetadata` and loaders. The CLI pre-renders some paths with no request at all;
// those render Macedonian.
export function languageFromRequest(request?: { url: string }): Language {
  return routeLanguage(request ? new URL(request.url).pathname : "/");
}
