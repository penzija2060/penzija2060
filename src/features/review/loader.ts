import { createServerLoader } from "expo-server";

import { pendingEndorsements } from "@/features/allies/repository.server";
import { mpsWithLatestPosition } from "@/features/mps/repository.server";
import { LIVE_PROGRESS } from "@/features/roadmap/data/live";
import { roadmapSnapshot } from "@/features/roadmap/repository.server";
import { requireDb, serverEnv } from "@/lib/env.server";
import { tryRetention } from "@/lib/retention.server";
import { siteCounts } from "@/lib/siteCounts.server";

import { reviewerFromRequest } from "./session.server";
import type { ReviewData, ReviewRoadmapItem } from "./types";

// The review page's loader, declared in the route file (Expo only registers a loader written
// there). It reads the session cookie: without a live one the page is the sign-in form and the
// data is not read at all, and nothing is deleted either (a visitor who has proved nothing must not
// make the database work). A signed-in visit runs the retention, so a page a reviewer opens weekly
// keeps the privacy page's promises. Sample mode (development without a database) has no
// accounts to sign in with, and none are invented.
export const reviewLoader = createServerLoader(async (request): Promise<ReviewData> => {
  if (serverEnv().sampleMode) return { state: "unavailable" };

  const db = requireDb();
  const now = new Date();

  const reviewer = await reviewerFromRequest(db, request, now);
  if (!reviewer) return { state: "login" };
  await tryRetention(db, now);

  // Four reads, each one statement: with the session and the retention this page sends six, of
  // the ten subrequests EAS Hosting allows a request (`src/lib/__tests__/subrequests.db.test.ts`
  // keeps every path at seven or fewer).
  const [pending, roadmapItems, mps, counts] = await Promise.all([
    pendingEndorsements(db),
    roadmapSnapshot(db),
    mpsWithLatestPosition(db),
    siteCounts(db),
  ]);

  const roadmap = [...roadmapItems.milestones, ...roadmapItems.demands].map(
    (item): ReviewRoadmapItem => ({
      key: item.key,
      kind: item.kind,
      lane: item.lane,
      order: item.order,
      title: item.title.mk,
      status: item.status,
      progress: item.progress ?? null,
      date: item.date ?? null,
      target: item.target ?? null,
      live: LIVE_PROGRESS[item.key] !== undefined,
    }),
  );

  return {
    state: "review",
    reviewer: { name: reviewer.name },
    pending: pending.map((row) => ({
      id: row.id,
      kind: row.kind,
      name: row.name,
      title: row.title,
      website: row.website,
      quote: row.quote,
      contactEmail: row.contactEmail,
      signedAt: row.signedAt.toISOString(),
    })),
    roadmap,
    mps,
    counts: {
      confirmed: counts.confirmed,
      pending: counts.pending,
      deleted: counts.deleted,
      organisations: counts.organisations,
      experts: counts.experts,
      mpsFor: counts.mpsFor,
      mpsTotal: counts.mpsTotal,
    },
  };
});
