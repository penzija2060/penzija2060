import { llmsTxt } from "@/lib/markdown/llms.server";
import { publicSiteOrigin } from "@/lib/origin.server";

// Static text built from the route list: it never touches the database, so it answers even where
// the rest of the site fails closed.
export function GET(request: Request) {
  return new Response(llmsTxt(publicSiteOrigin(request)), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600",
    },
  });
}
