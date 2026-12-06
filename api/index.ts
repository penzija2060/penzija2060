// The Vercel entry: every request that is not a static file in `dist/client` is rewritten here
// (`vercel.json`), and expo-server answers it from the `dist/server` export, exactly as the
// local `pnpm cls:serve` and the former EAS Hosting did. The location of this file is fixed by
// Vercel (`api/index.ts` → `/api/index`).
//
// Public pages are cached at Vercel's edge for an hour, which is what EAS Hosting did on its own:
// a page is rendered once per hour per edge location and served from the cache in between, so a
// quiet site answers fast and the database is read about once an hour per page. The private pages
// (`/pregled`, `/potvrdi`, `/dobredojde`, `/odjavi` and their `/en` twins) arrive here already
// marked `no-store` by `pageHeaders` in `app.config.ts`, and a header that is already set is left
// alone; API routes set their own and never pass through `beforeHTMLResponse`.
import path from "node:path";

import { createRequestHandler } from "expo-server/adapter/vercel";

const PUBLIC_PAGE_CACHE = "public, max-age=0, s-maxage=3600, stale-while-revalidate=600";

export default createRequestHandler(
  { build: path.join(__dirname, "../dist/server") },
  {
    beforeHTMLResponse(responseInit) {
      const status = responseInit.status ?? 200;
      if (status === 200 && !responseInit.headers.has("cache-control")) {
        responseInit.headers.set("cache-control", PUBLIC_PAGE_CACHE);
      }
      return responseInit;
    },
  },
);
