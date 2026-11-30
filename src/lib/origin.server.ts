import { serverEnv, type ServerEnv } from "./env.server";

// Writes must come from our own pages: a form on another site cannot post to our API.
export function isSameOrigin(request: Request): boolean {
  const header = request.headers.get("origin");
  return header !== null && header === new URL(request.url).origin;
}

// `https://site.test/path` -> `https://site.test`; undefined for what is not an address.
function bareOrigin(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const { origin: bare } = new URL(value);
    return bare === "null" ? undefined : bare;
  } catch {
    return undefined;
  }
}

/**
 * The site's own origin, for every absolute URL we publish (canonical and hreflang addresses, the
 * share image, the sitemap and robots.txt, the links in emails): PUBLIC_ORIGIN, else the request
 * URL's origin, else undefined (the CLI pre-renders some paths with no request). PUBLIC_ORIGIN is
 * reduced to a bare origin and skipped when it is not an address, so a mistyped one cannot fail a
 * page.
 *
 * `expo-server`'s `origin()` is deliberately not used. On EAS Hosting it is the request's `Origin`
 * header (vendor/eas.js), which the client picks, and these URLs are public and cached (the
 * sitemap for an hour); everywhere else it equals the request URL's origin, which is the fallback.
 */
export function publicSiteOrigin(
  request: { url: string },
  env?: Pick<ServerEnv, "publicOrigin">,
): string;
export function publicSiteOrigin(
  request?: { url: string },
  env?: Pick<ServerEnv, "publicOrigin">,
): string | undefined;
export function publicSiteOrigin(
  request?: { url: string },
  env: Pick<ServerEnv, "publicOrigin"> = serverEnv(),
): string | undefined {
  return bareOrigin(env.publicOrigin) ?? (request ? new URL(request.url).origin : undefined);
}

/** The same origin for a link in an email (built after `isSameOrigin`, so the request is ours). */
export function siteOrigin(request: Request, env: Pick<ServerEnv, "publicOrigin">): string {
  return publicSiteOrigin(request, env);
}
