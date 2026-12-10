import "@/bootstrap";

import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { PropsWithChildren } from "react";
import { getServerUnistyles, resetServerUnistyles } from "react-native-unistyles/server";

import { routeLanguage } from "@/i18n/route";
import { isPublicPage, markdownHref, pageOf } from "@/lib/markdown/negotiate";
import { fontPreloads } from "@/theme/fontPreloads";
import { keyframesCss } from "@/theme/keyframes";
import { INITIAL_THEME, lightTheme } from "@/theme/theme";

// Self-hosted (pnpm fonts), so visitors' browsers never contact a third party.
const FONTS_CSS = "/fonts/fonts.css";
// The page's content stays hidden until the Unistyles sheet has arrived. That sheet can only be
// written once the page has rendered, so it comes after the content in the HTML; a browser that
// paints the content as it streams in would show it unstyled and then move all of it when the
// sheet lands. Hidden content is not painted and cannot shift; `REVEAL` follows the sheet. Both
// are CSS in the document itself, so nothing waits for JavaScript.
const GATE = "#root { visibility: hidden; }";
const REVEAL = "#root { visibility: visible; }";

const baseCss = `body { background-color: ${lightTheme.colors.background}; -webkit-font-smoothing: antialiased; -webkit-text-size-adjust: 100%; }\n${GATE}\n${keyframesCss}`;

// The CSS Unistyles collected while the page rendered, so the server HTML arrives styled instead
// of flashing unstyled until the JavaScript runs. It must render after `children` (styles are
// only known once the page has rendered), hence at the end of <body>, before the app's scripts.
// The registry is reset so the next request starts empty. react-native-web's own sheet is
// already in headNodes.
function ServerStyles() {
  const styles = getServerUnistyles({ includeRNWStyles: false });
  resetServerUnistyles();
  return (
    <>
      {styles}
      <style dangerouslySetInnerHTML={{ __html: REVEAL }} />
    </>
  );
}

// Server rendering hands the document its scripts, styles and <Head> tags through
// useServerDocumentContext; without headNodes/bodyNodes the page ships no client JS. It also
// passes the request's `pathname`, which is how every /en page gets lang="en" in its HTML.
export default function Root({
  children,
  pathname,
}: PropsWithChildren<{ pathname?: string; params?: Record<string, string> }>) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  const language = routeLanguage(pathname ?? "/");
  // The page's Markdown twin, for the tools that look for one; only a public page has one (a
  // private page or an unknown address does not, and its link would lead to a 404).
  const twin =
    pathname !== undefined && isPublicPage(pageOf(pathname)) ? markdownHref(pathname) : null;

  return (
    <html
      lang={language}
      // The theme's name, which is what Unistyles puts on <html> once the page's JavaScript runs.
      // Its tokens are CSS variables under `:root.<theme>` and under `prefers-color-scheme`; without
      // the class a visitor whose system is in dark mode gets a page with no colours, fonts or
      // sizes until the script has loaded, and then every element moves.
      className={INITIAL_THEME}
      {...htmlAttributes}
      suppressHydrationWarning
    >
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content={lightTheme.colors.background} />
        <meta name="color-scheme" content="light" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        {twin !== null && <link rel="alternate" type="text/markdown" href={twin} />}
        {fontPreloads[language].map((href) => (
          <link key={href} rel="preload" href={href} as="font" type="font/woff2" crossOrigin="" />
        ))}
        <link rel="stylesheet" href={FONTS_CSS} />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: baseCss }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        <ServerStyles />
        {bodyNodes}
      </body>
    </html>
  );
}
