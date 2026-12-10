import type { AnyDb } from "@/db/atomic.server";
import type { PublicEndorsement } from "@/features/allies/types";
import { sampleEndorsements } from "@/features/allies/utils/sample.server";
import type { HomeCounts } from "@/features/home/types";
import type { MpRow } from "@/features/mps/types";
import type { RoadmapItem } from "@/features/roadmap/types";
import { approvedEndorsements } from "@/features/allies/repository.server";
import { ASSEMBLY_SEATS } from "@/features/mps/data/assembly";
import { mpsWithLatestPosition } from "@/features/mps/repository.server";
import { toMpRows } from "@/features/mps/utils/rows";
import { stepByNumber } from "@/features/recipe/data/steps";
import { parseStepNumber } from "@/features/recipe/utils/stepPath";
import { roadmapSnapshot } from "@/features/roadmap/repository.server";
import { byLaneAndOrder, toRoadmapItem, withLiveProgress } from "@/features/roadmap/utils/items";
import { sampleData } from "@/features/sample/sample.server";
import type { Language } from "@/i18n/languages";
import { requireDb, serverEnv } from "@/lib/env.server";
import { siteCounts } from "@/lib/siteCounts.server";

import { isPublicPage } from "./negotiate";
import {
  aboutMd,
  alliesMd,
  calculatorMd,
  faqMd,
  homeMd,
  mpsMd,
  pathMd,
  privacyMd,
  recipeIndexMd,
  sourcesMd,
  stepMd,
  type MdContext,
} from "./pages";

// The Markdown twin of a public page, from the same data the page's loader reads: the same
// repository functions, the same sample data in development without a database, and `requireDb`
// (a 503 in production without one). The housekeeping the home page carries is not run here: a
// twin reads, it never writes. `db` is for tests; the middleware passes none.

// The database for one twin, or `null` for the sample data (development only).
export const database = (db: AnyDb | undefined): AnyDb | null =>
  db ?? (serverEnv().sampleMode ? null : requireDb());

// ---------------------------------------------------------------------------------------------
// One loader per dataset, each a single statement (or the sample data when `source` is null), so
// a twin asks for what it renders and `llms-full.txt` asks for each dataset once.

const sampleRoadmap = () => sampleData.roadmap.map(toRoadmapItem).sort(byLaneAndOrder);

export type SiteCountsData = Omit<HomeCounts, "mpsTotal">;
export type RoadmapData = {
  milestones: RoadmapItem[];
  demands: RoadmapItem[];
  updatedAt: string | null;
};
export type AlliesDataset = { organisations: PublicEndorsement[]; experts: PublicEndorsement[] };

export async function loadCounts(source: AnyDb | null): Promise<SiteCountsData> {
  if (source === null) {
    const { supporters, lastNumber, organisations, mpsFor } = sampleData.counts;
    return { supporters, lastNumber, organisations, mpsFor };
  }
  const counts = await siteCounts(source);
  return {
    supporters: counts.confirmed,
    lastNumber: counts.lastNumber,
    organisations: counts.organisations,
    mpsFor: counts.mpsFor,
  };
}

export async function loadRoadmap(source: AnyDb | null): Promise<RoadmapData> {
  if (source !== null) return roadmapSnapshot(source);
  const items = sampleRoadmap();
  return {
    milestones: items.filter((item) => item.kind === "milestone"),
    demands: items.filter((item) => item.kind === "demand"),
    updatedAt: new Date(
      Math.max(...sampleData.roadmap.map((row) => row.updatedAt.getTime())),
    ).toISOString(),
  };
}

export async function loadAllies(source: AnyDb | null): Promise<AlliesDataset> {
  if (source === null) {
    return {
      organisations: sampleEndorsements("organisation"),
      experts: sampleEndorsements("person"),
    };
  }
  const [organisations, experts] = await Promise.all([
    approvedEndorsements(source, "organisation"),
    approvedEndorsements(source, "person"),
  ]);
  return { organisations, experts };
}

export async function loadMps(source: AnyDb | null): Promise<MpRow[]> {
  return source === null
    ? toMpRows(
        sampleData.mps.filter((mp) => mp.active),
        sampleData.mpPositions,
      )
    : mpsWithLatestPosition(source);
}

// ---------------------------------------------------------------------------------------------
// The pages that read data, from data already loaded.

export const homePage = (counts: SiteCountsData, demandItems: RoadmapItem[], ctx: MdContext) =>
  homeMd({ counts: { ...counts, mpsTotal: ASSEMBLY_SEATS }, demands: demandItems }, ctx);

// The milestones carry the live counts the page shows (`withLiveProgress`), so the twin and the
// page never disagree.
export const pathPage = (counts: SiteCountsData, roadmap: RoadmapData, ctx: MdContext) =>
  pathMd(
    {
      milestones: withLiveProgress(roadmap.milestones, {
        supporters: counts.supporters,
        organisations: counts.organisations,
        mps: counts.mpsFor,
      }),
      demands: roadmap.demands,
      updatedAt: roadmap.updatedAt,
    },
    ctx,
  );

export const alliesPage = (allies: AlliesDataset, ctx: MdContext) => alliesMd(allies, ctx);

export const mpsPage = (rows: MpRow[], ctx: MdContext) => mpsMd(rows, ctx);

export function about(ctx: MdContext) {
  const { contactEmail, repositoryUrl } = serverEnv();
  return aboutMd({ contactEmail: contactEmail ?? null, repositoryUrl: repositoryUrl ?? null }, ctx);
}

export const STATIC: Record<string, (ctx: MdContext) => string> = {
  "/presmetaj": (ctx) => calculatorMd(undefined, ctx),
  "/recept": (ctx) => recipeIndexMd(undefined, ctx),
  "/prasanja": (ctx) => faqMd(undefined, ctx),
  "/za-nas": about,
  "/izvori": (ctx) => sourcesMd(undefined, ctx),
  "/privatnost": (ctx) => privacyMd(undefined, ctx),
};

/**
 * The Markdown of `page` (a Macedonian path from `SITEMAP_PATHS`) in `language`, or `null` when
 * `page` is not a public page (a private page, an API route, a step that is not 1 to 10). Reads the
 * database only for `/`, `/patot`, `/sojuznici` and `/pratenici`.
 */
export async function renderMarkdown(
  page: string,
  language: Language,
  origin: string,
  db?: AnyDb,
): Promise<string | null> {
  if (!isPublicPage(page)) return null;
  const ctx: MdContext = { language, origin };

  const step = /^\/recept\/([^/]+)$/.exec(page);
  if (step !== null) {
    const n = parseStepNumber(step[1]);
    const found = n === null ? undefined : stepByNumber(n);
    return found === undefined ? null : stepMd(found, ctx);
  }

  switch (page) {
    case "/": {
      // Two statements, as the home page's own (less its housekeeping).
      const source = database(db);
      const [counts, roadmap] = await Promise.all([loadCounts(source), loadRoadmap(source)]);
      return homePage(counts, roadmap.demands, ctx);
    }
    case "/patot": {
      const source = database(db);
      const [counts, roadmap] = await Promise.all([loadCounts(source), loadRoadmap(source)]);
      return pathPage(counts, roadmap, ctx);
    }
    case "/sojuznici":
      return alliesPage(await loadAllies(database(db)), ctx);
    case "/pratenici":
      return mpsPage(await loadMps(database(db)), ctx);
  }
  return STATIC[page]?.(ctx) ?? null;
}
