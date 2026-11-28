import { en } from "@/i18n/en";
import type { Language } from "@/i18n/languages";
import { mk } from "@/i18n/mk";
import { localizedHref } from "@/i18n/route";
import { breakpoints, lightTheme } from "@/theme/theme";

import { siteTitle } from "./metadata";

const trees = { mk, en };

const px = (value: number | undefined) => `${value ?? 0}px`;

const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// The 404 for an address the router would otherwise answer with HTTP 200 (`/recept/11`): a whole
// page in one string, because the middleware answers before any page renders. It carries its own
// CSS, built from the theme's values (the one place a style string is written by hand), no
// script, and a link home. It is not for search engines to index.
export function notFoundHtml(language: Language): string {
  const { notFound, app } = trees[language];
  const { colors, space, radius, fonts, typography } = lightTheme;
  const h1 = typography.h1.fontSize;
  const title = escapeHtml(siteTitle(notFound.title, language));

  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title}</title>
<style>
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: ${space.s4}px; background: ${colors.background}; color: ${colors.ink}; font-family: ${fonts.body}; font-size: ${typography.body.fontSize}px; line-height: ${typography.body.lineHeight}px; }
main { width: 100%; max-width: 560px; display: flex; flex-direction: column; align-items: flex-start; gap: ${space.s4}px; padding: ${space.s6}px; background: ${colors.card}; border: 1px solid ${colors.line}; border-radius: ${radius.lg}px; }
p { margin: 0; color: ${colors.body}; }
.brand { font-size: ${typography.caption.fontSize}px; line-height: ${typography.caption.lineHeight}px; font-weight: 700; color: ${colors.muted}; }
h1 { margin: 0; font-size: ${px(h1.xs)}; line-height: 1.1; font-weight: 800; letter-spacing: -0.025em; }
@media (min-width: ${breakpoints.md}px) { h1 { font-size: ${px(h1.md)}; } }
a { display: inline-flex; align-items: center; min-height: 50px; padding: 0 22px; border-radius: ${radius.pill}px; background: ${colors.primary}; color: ${colors.onPrimary}; font-weight: 700; font-size: 15px; text-decoration: none; }
a:hover { background: ${colors.primaryHover}; }
a:focus-visible { outline: 3px solid ${colors.ink}; outline-offset: 2px; }
</style>
</head>
<body>
<main>
<span class="brand">${escapeHtml(app.brand)}</span>
<h1>${escapeHtml(notFound.title)}</h1>
<p>${escapeHtml(notFound.description)}</p>
<a href="${localizedHref("/", language)}">${escapeHtml(notFound.home)}</a>
</main>
</body>
</html>
`;
}
