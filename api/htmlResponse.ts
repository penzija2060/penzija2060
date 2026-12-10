// The Vercel entry's `beforeHTMLResponse` (`api/index.ts`), on its own so a test can call it.
//
// Public pages are cached at Vercel's edge for an hour: a 200 that sets no `Cache-Control` gets
// the public header, and a header that is already set (the private pages' `no-store`, from
// `pageHeaders` in `app.config.ts`) is left alone. Every HTML response varies on `Accept`, because
// the same address answers Markdown to a request that prefers it (`src/app/+middleware.ts`), and
// a shared cache that stored the HTML without `Vary` could hand it to such a request. Vercel's own
// cache keys on `Accept` already; the header is for every other cache on the way.
const PUBLIC_PAGE_CACHE = "public, max-age=0, s-maxage=3600, stale-while-revalidate=600";

export function htmlResponseInit<T extends ResponseInit & { headers: Headers }>(
  responseInit: T,
): T {
  const status = responseInit.status ?? 200;
  if (status === 200 && !responseInit.headers.has("cache-control")) {
    responseInit.headers.set("cache-control", PUBLIC_PAGE_CACHE);
  }
  responseInit.headers.set("vary", "Accept");
  return responseInit;
}
