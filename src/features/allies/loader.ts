import { createServerLoader } from "expo-server";

import { sampleData } from "@/features/sample/sample.server";
import { languageFromRequest } from "@/i18n/route";
import { requireDb, serverEnv } from "@/lib/env.server";

import { approvedEndorsements } from "./repository.server";
import type { AlliesData, EndorsementKind, PublicEndorsement } from "./types";
import { toPublicEndorsement } from "./utils/public";

// Both language routes use this one loader, because Expo only registers a route's loader when the
// route file itself declares `export const loader` (a re-export is not seen). It returns the
// approved endorsements as `PublicEndorsement`s and nothing from a pending or rejected row, and
// never an address or a reviewer's note: the type has no place for them. Sample mode (development
// without a database, never production) serves the fake endorsements of `sampleData` and says so.
export const sampleEndorsements = (kind: EndorsementKind): PublicEndorsement[] =>
  sampleData.endorsements
    .filter((row) => row.kind === kind && row.status === "approved")
    .sort((a, b) => a.signedAt.getTime() - b.signedAt.getTime() || a.id - b.id)
    .map(toPublicEndorsement);

export const alliesLoader = createServerLoader(async (request): Promise<AlliesData> => {
  const language = languageFromRequest(request);

  if (serverEnv().sampleMode) {
    return {
      language,
      organisations: sampleEndorsements("organisation"),
      experts: sampleEndorsements("person"),
      isSample: true,
    };
  }

  const db = requireDb();
  const [organisations, experts] = await Promise.all([
    approvedEndorsements(db, "organisation"),
    approvedEndorsements(db, "person"),
  ]);
  return { language, organisations, experts, isSample: false };
});
