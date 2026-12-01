import type { ExpoConfig } from "expo/config";

// Private pages: never cached by a browser, proxy or CDN. A loader cannot set page headers, so the
// router plugin does it (see spec section 13, item 18). Each page has an /en twin.
const PRIVATE_PAGES = ["/pregled", "/potvrdi", "/dobredojde", "/odjavi"];
const NO_STORE_PAGES = PRIVATE_PAGES.flatMap((path) => [path, `/en${path}`]).map((source) => ({
  source,
  headers: { "Cache-Control": "no-store" },
}));

const config: ExpoConfig = {
  name: "Пензија 2060",
  slug: "penzija-2060",
  owner: "penzija-2060",
  scheme: "penzija2060",
  version: "0.1.0",
  userInterfaceStyle: "light",
  web: {
    bundler: "metro",
    output: "server",
  },
  plugins: [["expo-router", { sitemap: false, pageHeaders: NO_STORE_PAGES }]],
  experiments: {
    typedRoutes: true,
  },
  extra: { eas: { projectId: "2843afe6-9dcd-4621-826e-b12339e6cb37" } },
};

export default config;
