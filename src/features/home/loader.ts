import { createServerLoader } from "expo-server";

import { approvedCount } from "@/features/allies/repository.server";
import { inputsFromSearchParams } from "@/features/calculator/utils/params";
import { ASSEMBLY_SEATS } from "@/features/mps/data/assembly";
import { mpTally } from "@/features/mps/repository.server";
import { demands } from "@/features/roadmap/repository.server";
import { byLaneAndOrder, toRoadmapItem } from "@/features/roadmap/utils/items";
import { sampleData } from "@/features/sample/sample.server";
import { joinFormOptions } from "@/features/supporters/joinData.server";
import { confirmedCount, lastAssignedNumber } from "@/features/supporters/repository.server";
import { languageFromRequest } from "@/i18n/route";
import { requireDb, serverEnv } from "@/lib/env.server";
import { touchRetention } from "@/lib/retention.server";

import type { HomeCounts, HomeData } from "./types";

const sampleCounts = (): HomeCounts => ({
  ...sampleData.counts,
  mpsTotal: ASSEMBLY_SEATS,
});

// Both language routes use this one loader, because Expo only registers a route's loader when the
// route file itself declares `export const loader` (a re-export is not seen). The counts count
// confirmed supporters and approved organisations only; sample mode (development without a
// database, never production) serves the fake data of `sampleData` and says so.
export const homeLoader = createServerLoader(async (request): Promise<HomeData> => {
  const env = serverEnv();
  const inputs = inputsFromSearchParams(new URL(request.url).searchParams);
  const page = {
    language: languageFromRequest(request),
    inputs,
    fromUrl: inputs !== null,
    isSample: env.sampleMode,
    ...joinFormOptions(env),
  };

  if (env.sampleMode) {
    return {
      ...page,
      counts: sampleCounts(),
      demands: sampleData.roadmap
        .filter((row) => row.kind === "demand")
        .map(toRoadmapItem)
        .sort(byLaneAndOrder),
    };
  }

  const db = requireDb();
  // The home page is the one every visitor loads, so it carries the housekeeping the privacy page
  // promises (expired pledges and the rest are deleted); at most once an hour, and never a failure.
  // It runs beside the count queries rather than before them, so a visitor who happens to be the
  // one it is due for does not wait for it.
  const [supporters, lastNumber, organisations, tally, demandItems] = await Promise.all([
    confirmedCount(db),
    lastAssignedNumber(db),
    approvedCount(db, "organisation"),
    mpTally(db),
    demands(db),
    touchRetention(db),
  ]);
  return {
    ...page,
    counts: { supporters, lastNumber, organisations, mpsFor: tally.for, mpsTotal: ASSEMBLY_SEATS },
    demands: demandItems,
  };
});
