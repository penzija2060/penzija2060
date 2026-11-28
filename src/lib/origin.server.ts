import { origin } from "expo-server";

import type { ServerEnv } from "./env.server";

// Writes must come from our own pages: a form on another site cannot post to our API.
export function isSameOrigin(request: Request): boolean {
  const header = request.headers.get("origin");
  return header !== null && header === new URL(request.url).origin;
}

/**
 * The site's own origin, for links in emails: the runtime's (`expo-server`'s `origin()`) when it
 * has one, else PUBLIC_ORIGIN, else the request URL's. `origin()` throws outside a request and on
 * runtimes that do not support it, and is null where the runtime has no origin.
 */
export function siteOrigin(request: Request, env: Pick<ServerEnv, "publicOrigin">): string {
  let runtime: string | null = null;
  try {
    runtime = origin();
  } catch {
    runtime = null;
  }
  return runtime || env.publicOrigin || new URL(request.url).origin;
}
