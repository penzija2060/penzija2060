import { createServerLoader } from "expo-server";

import { approvedCount, pendingEndorsements } from "@/features/allies/repository.server";
import { mpsWithLatestPosition, mpTally } from "@/features/mps/repository.server";
import { LIVE_PROGRESS } from "@/features/roadmap/data/live";
import { demands, milestones } from "@/features/roadmap/repository.server";
import { supporterCounts } from "@/features/supporters/repository.server";
import { requireDb, serverEnv } from "@/lib/env.server";
import { errorLabel } from "@/lib/http.server";
import { tryRetention } from "@/lib/retention.server";

import { reviewerFromRequest } from "./session.server";
import type { ReviewData, ReviewRoadmapItem } from "./types";

// The review page's loader, declared in the route file (Expo only registers a loader written
// there). It reads the session cookie: without a live one the page is the sign-in form and the
// data is not read at all, and nothing is deleted either (a visitor who has proved nothing must not
// make the database work). A signed-in visit runs the retention, so a page a reviewer opens weekly
// keeps the privacy page's promises. Sample mode (development without a database) has no
// accounts to sign in with, and none are invented.
async function logged<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    const cause = (error as { cause?: { name?: string; message?: string } }).cause;
    console.error(
      `review loader: ${errorLabel(error)}; cause: ${cause?.name ?? "none"} ${(cause?.message ?? "").slice(0, 200)}`,
    );
    throw error;
  }
}

export const reviewLoader = createServerLoader(async (request): Promise<ReviewData> => {
  if (serverEnv().sampleMode) return { state: "unavailable" };

  const db = requireDb();
  const now = new Date();

  const reviewer = await reviewerFromRequest(db, request, now);
  if (!reviewer) return { state: "login" };
  await tryRetention(db, now);

  // Two batches, never more than four queries in flight: a Cloudflare Worker keeps six connections
  // open at once and this page asks for more than any other; a failure names its cause (no
  // parameters) in the log, which the thrown DrizzleQueryError does not.
  const [pending, milestoneItems, demandItems, mps] = await logged(() =>
    Promise.all([pendingEndorsements(db), milestones(db), demands(db), mpsWithLatestPosition(db)]),
  );
  const [tally, pledges, organisations, experts] = await logged(() =>
    Promise.all([
      mpTally(db),
      supporterCounts(db),
      approvedCount(db, "organisation"),
      approvedCount(db, "person"),
    ]),
  );

  const roadmap = [...milestoneItems, ...demandItems].map((item): ReviewRoadmapItem => ({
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
  }));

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
    counts: { ...pledges, organisations, experts, mpsFor: tally.for, mpsTotal: tally.total },
  };
});
