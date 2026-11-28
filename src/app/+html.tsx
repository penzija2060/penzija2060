import "@/bootstrap";

import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { PropsWithChildren } from "react";
import { getServerUnistyles, resetServerUnistyles } from "react-native-unistyles/server";

import { lightTheme } from "@/theme/theme";

// Self-hosted (pnpm fonts), so visitors' browsers never contact a third party.
const FONTS_CSS = "/fonts/fonts.css";
// Filled in when the font files exist (Task 2: pnpm fonts).
const PRELOAD: string[] = [];

const baseCss = `body { background-color: ${lightTheme.colors.background}; -webkit-font-smoothing: antialiased; -webkit-text-size-adjust: 100%; }`;

// The CSS Unistyles collected while the page rendered, so the server HTML arrives styled instead
// of flashing unstyled until the JavaScript runs. It must render after `children` (styles are
// only known once the page has rendered), hence at the end of <body>, before the app's scripts.
// The registry is reset so the next request starts empty. react-native-web's own sheet is
// already in headNodes.
function ServerStyles() {
  const styles = getServerUnistyles({ includeRNWStyles: false });
  resetServerUnistyles();
  return styles;
}

// Server rendering hands the document its scripts, styles and <Head> tags through
// useServerDocumentContext; without headNodes/bodyNodes the page ships no client JS.
export default function Root({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();

  return (
    <html lang="mk" {...htmlAttributes} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content={lightTheme.colors.background} />
        <meta name="color-scheme" content="light" />
        {PRELOAD.map((href) => (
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
