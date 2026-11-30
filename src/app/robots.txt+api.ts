import { publicSiteOrigin } from "@/lib/origin.server";
import { robotsTxt } from "@/lib/sitemap";

// Static text, like the sitemap it points to: never the database, never a 503.
export function GET(request: Request) {
  return new Response(robotsTxt(publicSiteOrigin(request)), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
