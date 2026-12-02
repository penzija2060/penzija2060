import { createServerLoader } from "expo-server";

import { sampleData } from "@/features/sample/sample.server";
import { joinFormData, joinFormOptions } from "@/features/supporters/joinData.server";
import { nextNumber } from "@/features/supporters/utils/counts";
import { languageFromRequest } from "@/i18n/route";
import { requireDb, serverEnv } from "@/lib/env.server";
import { siteCounts } from "@/lib/siteCounts.server";

import { roadmapSnapshot } from "./repository.server";
import type { PathData } from "./types";
import { byLaneAndOrder, toRoadmapItem, withLiveProgress } from "./utils/items";

// Both language routes use this one loader, because Expo only registers a route's loader when the
// route file itself declares `export const loader` (a re-export is not seen). Three milestones show
// the live counts the home page shows (`LIVE_PROGRESS`), so the two pages never disagree; the
// rest come from the table. Sample mode (development without a database, never production) serves
// the fake data of `sampleData` and says so.
export const pathLoader = createServerLoader(async (request): Promise<PathData> => {
  const env = serverEnv();
  const language = languageFromRequest(request);

  if (env.sampleMode) {
    const items = sampleData.roadmap.map(toRoadmapItem).sort(byLaneAndOrder);
    const { counts } = sampleData;
    return {
      language,
      isSample: true,
      milestones: withLiveProgress(
        items.filter((item) => item.kind === "milestone"),
        { supporters: counts.supporters, organisations: counts.organisations, mps: counts.mpsFor },
      ),
      demands: items.filter((item) => item.kind === "demand"),
      updatedAt: new Date(
        Math.max(...sampleData.roadmap.map((row) => row.updatedAt.getTime())),
      ).toISOString(),
      join: await joinFormData(),
    };
  }

  const db = requireDb();
  // Two statements (the counts, the join form's next number included, and the items): on EAS
  // Hosting every query is a subrequest of the Worker, and a request is allowed ten.
  const [counts, roadmap] = await Promise.all([siteCounts(db), roadmapSnapshot(db)]);
  return {
    language,
    isSample: false,
    milestones: withLiveProgress(roadmap.milestones, {
      supporters: counts.confirmed,
      organisations: counts.organisations,
      mps: counts.mpsFor,
    }),
    demands: roadmap.demands,
    updatedAt: roadmap.updatedAt,
    join: { nextNumber: nextNumber(counts.lastNumber), ...joinFormOptions(env) },
  };
});
