import { handleEndorse, liveEndorseDeps } from "@/features/allies/api.server";

// POST { kind, name, title, website, quote, contactEmail, publishConsentVersion, language,
// website_confirm }: the sign form of /sojuznici. See handleEndorse.
export function POST(request: Request) {
  return handleEndorse(request, liveEndorseDeps());
}
