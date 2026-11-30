import { publicSiteOrigin } from "@/lib/origin.server";
import { sitemapXml } from "@/lib/sitemap";

// Static text built from the route list: it never touches the database, so it answers even where
// the rest of the site fails closed.
export function GET(request: Request) {
  return new Response(sitemapXml(publicSiteOrigin(request)), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
