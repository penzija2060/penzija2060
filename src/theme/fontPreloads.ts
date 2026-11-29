// Written by scripts/fonts.ts (pnpm fonts); do not edit. The font files each language's pages
// preload, in the order they are needed (src/app/+html.tsx).
export const fontPreloads = {
  mk: [
    "/fonts/onest-cyrillic-400-normal.woff2",
    "/fonts/onest-cyrillic-800-normal.woff2",
    "/fonts/onest-cyrillic-600-normal.woff2",
    "/fonts/onest-cyrillic-700-normal.woff2",
    "/fonts/onest-latin-400-normal.woff2",
    "/fonts/onest-latin-800-normal.woff2",
    "/fonts/onest-latin-600-normal.woff2",
    "/fonts/onest-latin-700-normal.woff2",
    "/fonts/unbounded-latin-900-normal.woff2",
    "/fonts/jetbrains-mono-cyrillic-500-normal.woff2",
    "/fonts/jetbrains-mono-latin-500-normal.woff2",
    "/fonts/jetbrains-mono-latin-700-normal.woff2",
  ],
  en: [
    "/fonts/onest-latin-400-normal.woff2",
    "/fonts/onest-latin-800-normal.woff2",
    "/fonts/onest-latin-600-normal.woff2",
    "/fonts/onest-latin-700-normal.woff2",
    "/fonts/onest-cyrillic-400-normal.woff2",
    "/fonts/onest-cyrillic-800-normal.woff2",
    "/fonts/onest-cyrillic-700-normal.woff2",
    "/fonts/unbounded-latin-900-normal.woff2",
    "/fonts/jetbrains-mono-latin-500-normal.woff2",
    "/fonts/jetbrains-mono-latin-700-normal.woff2",
    "/fonts/jetbrains-mono-cyrillic-500-normal.woff2",
  ],
} as const;
