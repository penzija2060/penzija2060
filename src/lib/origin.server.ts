import { origin } from "expo-server";

import { serverEnv, type ServerEnv } from "./env.server";

// Writes must come from our own pages: a form on another site cannot post to our API.
export function isSameOrigin(request: Request): boolean {
  const header = request.headers.get("origin");
  return header !== null && header === new URL(request.url).origin;
}

// The runtime's own origin (`expo-server`'s `origin()`), or null: it throws outside a request and
// on runtimes that do not support it, and is null where the runtime has no origin.
function runtimeOrigin(): string | null {
  try {
    return origin();
  } catch {
    return null;
  }
}

/**
 * The site's own origin, for links in emails: the runtime's when it has one, else PUBLIC_ORIGIN,
 * else the request URL's.
 */
export function siteOrigin(request: Request, env: Pick<ServerEnv, "publicOrigin">): string {
  return runtimeOrigin() || env.publicOrigin || new URL(request.url).origin;
}

// `https://site.test/path` → `https://site.test`; undefined for what is not an address.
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
 * The origin that public absolute URLs (canonical and hreflang addresses, the share image, the
 * sitemap) are built on: the runtime's, else PUBLIC_ORIGIN, else the request URL's, else undefined
 * (the CLI pre-renders some paths with no request). The runtime's and PUBLIC_ORIGIN are reduced
 * to a bare origin and skipped when they are not an address, so a mistyped PUBLIC_ORIGIN cannot
 * fail a page.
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
  return (
    bareOrigin(runtimeOrigin()) ??
    bareOrigin(env.publicOrigin) ??
    (request ? new URL(request.url).origin : undefined)
  );
}
