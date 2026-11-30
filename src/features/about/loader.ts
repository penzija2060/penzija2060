import { createServerLoader } from "expo-server";

import type { Language } from "@/i18n/languages";
import { languageFromRequest } from "@/i18n/route";
import { serverEnv } from "@/lib/env.server";

export type AboutData = {
  language: Language;
  // The public contact address (`CONTACT_EMAIL`); null until the maintainer sets one. The page
  // never shows a placeholder address.
  contactEmail: string | null;
  // The public repository (`REPOSITORY_URL`); null until it exists, and the licence card has no
  // link until then.
  repositoryUrl: string | null;
};

// Both language routes use this one loader, because Expo only registers a route's loader when the
// route file itself declares `export const loader` (a re-export is not seen). It reads two public
// settings and nothing else: no database, so the page answers in production without one.
export const aboutLoader = createServerLoader(async (request): Promise<AboutData> => {
  const { contactEmail, repositoryUrl } = serverEnv();
  return {
    language: languageFromRequest(request),
    contactEmail: contactEmail ?? null,
    repositoryUrl: repositoryUrl ?? null,
  };
});
