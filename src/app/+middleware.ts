import type { MiddlewareFunction, MiddlewareSettings } from "expo-server";

import { isStepPath } from "@/features/recipe/utils/stepPath";
import { notFoundHtml } from "@/lib/notFoundHtml";

// The router renders `/recept/[n]` for any value with HTTP 200, and a loader cannot change the
// status. So this answers the addresses that are not one of the ten steps with a real 404 before
// any page renders. The loader of the page throws a 404 too, for the client-side navigation that
// never passes through here.
export const unstable_settings: MiddlewareSettings = {
  matcher: { methods: ["GET", "HEAD"], patterns: ["/recept/[n]", "/en/recept/[n]"] },
};

const middleware: MiddlewareFunction = (request) => {
  const { pathname } = new URL(request.url);
  // The loader endpoint (`/_expo/loaders/recept/11`) is the loader's to answer.
  if (pathname.startsWith("/_expo/")) return;

  const path = isStepPath(pathname);
  if (path.ok) return;

  return new Response(request.method === "HEAD" ? null : notFoundHtml(path.language), {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
};

export default middleware;
