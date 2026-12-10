import type { MiddlewareFunction, MiddlewareSettings } from "expo-server";

import { isStepPath } from "@/features/recipe/utils/stepPath";
import type { Language } from "@/i18n/languages";
import { localizedHref, routeLanguage } from "@/i18n/route";
import { isPublicPage, markdownPath, pageOf, prefersMarkdown } from "@/lib/markdown/negotiate";
import { renderMarkdown } from "@/lib/markdown/serve.server";
import { notFoundHtml } from "@/lib/notFoundHtml";
import { publicSiteOrigin } from "@/lib/origin.server";
import { SITEMAP_PATHS } from "@/lib/sitemap";

// Two jobs, before any page renders.
//
// 1. The Markdown twins. Every public page answers as Markdown at `<path>.md` (the home page at
//    `/index.md` and `/en/index.md`), and at its own address when the `Accept` header prefers
//    `text/markdown` to HTML. A `Response` returned here bypasses `beforeHTMLResponse` and
//    `pageHeaders`, so the twin sets its own cache and `Vary` headers. Any other `.md` address
//    (a private page, an API route, a step that is not one of the ten, a trailing slash) is a
//    plain-text 404 rather than the router's HTML one; that is why the matcher lists the RegExp:
//    a string pattern can never end in `.md` after a catch-all segment.
// 2. The router renders `/recept/[n]` for any value with HTTP 200, and a loader cannot change the
//    status. So the addresses that are not one of the ten steps get a real 404 here. The loader of
//    the page throws a 404 too, for the client-side navigation that never passes through here.

const MARKDOWN_SUFFIX = /\.md\/?$/;

export const unstable_settings: MiddlewareSettings = {
  matcher: {
    methods: ["GET", "HEAD"],
    patterns: [
      ...SITEMAP_PATHS.filter((path) => !/^\/recept\/\d+$/.test(path)).flatMap((path) => [
        localizedHref(path, "mk"),
        localizedHref(path, "en"),
      ]),
      "/recept/[n]",
      "/en/recept/[n]",
      MARKDOWN_SUFFIX,
    ],
  },
};

type Incoming = Parameters<MiddlewareFunction>[0];

const notFoundText = (request: Incoming) =>
  new Response(request.method === "HEAD" ? null : "Not found\n", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      Vary: "Accept",
    },
  });

async function markdown(request: Incoming, page: string, language: Language) {
  const body = await renderMarkdown(page, language, publicSiteOrigin(request));
  if (body === null) return notFoundText(request);
  return new Response(request.method === "HEAD" ? null : body, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600",
      Vary: "Accept",
    },
  });
}

const middleware: MiddlewareFunction = async (request) => {
  const { pathname } = new URL(request.url);
  // The loader endpoint (`/_expo/loaders/recept/11`) is the loader's to answer.
  if (pathname.startsWith("/_expo/")) return;

  if (MARKDOWN_SUFFIX.test(pathname)) {
    const twin = markdownPath(pathname);
    return twin !== null && isPublicPage(twin.page)
      ? markdown(request, twin.page, twin.language)
      : notFoundText(request);
  }

  const page = pageOf(pathname);
  if (isPublicPage(page) && prefersMarkdown(request.headers.get("accept"))) {
    return markdown(request, page, routeLanguage(pathname));
  }

  if (!/^(?:\/en)?\/recept\/[^/]+\/?$/.test(pathname)) return;
  const path = isStepPath(pathname);
  if (path.ok) return;

  return new Response(request.method === "HEAD" ? null : notFoundHtml(path.language), {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
};

export default middleware;
