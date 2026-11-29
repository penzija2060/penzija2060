import { createServerLoader } from "expo-server";

import { approvedCount } from "@/features/allies/repository.server";
import { mpTally } from "@/features/mps/repository.server";
import { sampleData } from "@/features/sample/sample.server";
import { joinFormData } from "@/features/supporters/joinData.server";
import { confirmedCount } from "@/features/supporters/repository.server";
import { languageFromRequest } from "@/i18n/route";
import { requireDb, serverEnv } from "@/lib/env.server";

import { demands, lastUpdated, milestones } from "./repository.server";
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
  const [supporters, organisations, tally, milestoneItems, demandItems, updatedAt, join] =
    await Promise.all([
      confirmedCount(db),
      approvedCount(db, "organisation"),
      mpTally(db),
      milestones(db),
      demands(db),
      lastUpdated(db),
      joinFormData(),
    ]);
  return {
    language,
    isSample: false,
    milestones: withLiveProgress(milestoneItems, { supporters, organisations, mps: tally.for }),
    demands: demandItems,
    updatedAt,
    join,
  };
});
