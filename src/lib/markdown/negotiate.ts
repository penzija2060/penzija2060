import type { Language } from "@/i18n/languages";
import { routeLanguage, stripLanguage } from "@/i18n/route";
import { SITEMAP_PATHS } from "@/lib/sitemap";

// Which representation a request asks for, and where a page's Markdown twin lives. Pure: the
// middleware, the page head and the tests share it, and it needs no i18n or database.

// The q of one media range: 1 when absent or not a number in [0, 1] (a malformed q is read as the
// default rather than as a rejection), 0 meaning "not this".
function quality(params: string[]): number {
  for (const param of params) {
    const [name = "", value = ""] = param.split("=").map((part) => part.trim());
    if (name.toLowerCase() !== "q") continue;
    const q = Number(value);
    return value !== "" && Number.isFinite(q) && q >= 0 && q <= 1 ? q : 1;
  }
  return 1;
}

/**
 * Does this `Accept` header prefer Markdown to HTML? Only when `text/markdown` is listed by name
 * with q > 0 and its q is higher than the best of `text/html`, `text/*` and the wildcard; equal
 * q-values go to the HTML page, so a browser that lists both gets what it renders.
 */
export function prefersMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  let markdown = 0;
  let html = 0;
  for (const range of accept.split(",")) {
    const [type = "", ...params] = range.split(";").map((part) => part.trim());
    const q = quality(params);
    const media = type.toLowerCase();
    if (media === "text/markdown") markdown = Math.max(markdown, q);
    else if (media === "text/html" || media === "text/*" || media === "*/*") {
      html = Math.max(html, q);
    }
  }
  return markdown > 0 && markdown > html;
}

/**
 * The page and language a `.md` address names: `/recept/3.md` → `/recept/3`, `/en/index.md` → `/`
 * in English. `null` without the suffix, and for `/.md` and `/en.md` (the home page's twin is
 * `index.md`). No trailing-slash normalisation: `/recept/3.md/` is not a twin address.
 */
export function markdownPath(pathname: string): { page: string; language: Language } | null {
  if (!pathname.endsWith(".md")) return null;
  const base = pathname.slice(0, -".md".length);
  const page = stripLanguage(base);
  if (page === "" || page === "/") return null;
  return { page: page === "/index" ? "/" : page, language: routeLanguage(base) };
}

/** The address of a page's twin, for the page's `<link rel="alternate">`. */
export function markdownHref(pathname: string): string {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return path === "/" || path === "/en" ? `${path.replace(/\/$/, "")}/index.md` : `${path}.md`;
}

/** The page of a pathname without its language prefix or a trailing slash: `/en/patot/` → `/patot`. */
export function pageOf(pathname: string): string {
  const page = stripLanguage(pathname);
  return page.length > 1 ? page.replace(/\/+$/, "") : page;
}

const PUBLIC = new Set(SITEMAP_PATHS);

/** Is `page` (a Macedonian path, as `markdownPath` and `pageOf` give it) one of the public pages? */
export const isPublicPage = (page: string): boolean => PUBLIC.has(page);
