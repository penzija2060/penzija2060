import { createServerLoader } from "expo-server";

import { sampleData } from "@/features/sample/sample.server";
import { languageFromRequest } from "@/i18n/route";
import { requireDb, serverEnv } from "@/lib/env.server";

import { mpsWithLatestPosition } from "./repository.server";
import type { MpsData } from "./types";
import { partyIn } from "./utils/parties";
import { toMpRows } from "./utils/rows";

// Both language routes use this one loader, because Expo only registers a route's loader when the
// route file itself declares `export const loader` (a re-export is not seen). It returns every
// active member with where they stand now, and the `partija` of the URL when the rows have such a
// party: the screen filters from that one value, so the server and the client render the same
// rows. Sample mode (development without a database, never production) serves made-up members.
export const mpsLoader = createServerLoader(async (request): Promise<MpsData> => {
  const language = languageFromRequest(request);
  const requested = new URL(request.url).searchParams.get("partija");

  if (serverEnv().sampleMode) {
    const rows = toMpRows(
      sampleData.mps.filter((mp) => mp.active),
      sampleData.mpPositions,
    );
    return { language, rows, party: partyIn(rows, requested), isSample: true };
  }

  const rows = await mpsWithLatestPosition(requireDb());
  return { language, rows, party: partyIn(rows, requested), isSample: false };
});
