import { StatusError } from "expo-server";

import { llmsFullTxt } from "@/lib/markdown/llms.server";
import { publicSiteOrigin } from "@/lib/origin.server";

// Every page as one Markdown file, from the same data as the pages. It reads the database, so in
// production without one it answers 503 like the loaders do.
export async function GET(request: Request) {
  try {
    return new Response(await llmsFullTxt(publicSiteOrigin(request)), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600",
      },
    });
  } catch (error) {
    if (error instanceof StatusError) return new Response(null, { status: error.status });
    throw error;
  }
}
