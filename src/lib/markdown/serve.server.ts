import type { AnyDb } from "@/db/atomic.server";
import { sampleEndorsements } from "@/features/allies/loader";
import { approvedEndorsements } from "@/features/allies/repository.server";
import { ASSEMBLY_SEATS } from "@/features/mps/data/assembly";
import { mpsWithLatestPosition } from "@/features/mps/repository.server";
import { toMpRows } from "@/features/mps/utils/rows";
import { stepByNumber } from "@/features/recipe/data/steps";
import { parseStepNumber } from "@/features/recipe/utils/stepPath";
import { demands, roadmapSnapshot } from "@/features/roadmap/repository.server";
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
const database = (db: AnyDb | undefined): AnyDb | null =>
  db ?? (serverEnv().sampleMode ? null : requireDb());

const sampleRoadmap = () => sampleData.roadmap.map(toRoadmapItem).sort(byLaneAndOrder);

async function home(db: AnyDb | undefined, ctx: MdContext) {
  const source = database(db);
  if (source === null) {
    return homeMd(
      {
        counts: { ...sampleData.counts, mpsTotal: ASSEMBLY_SEATS },
        demands: sampleRoadmap().filter((item) => item.kind === "demand"),
      },
      ctx,
    );
  }
  // Two statements, as the home page's own (less its housekeeping).
  const [counts, demandItems] = await Promise.all([siteCounts(source), demands(source)]);
  return homeMd(
    {
      counts: {
        supporters: counts.confirmed,
        lastNumber: counts.lastNumber,
        organisations: counts.organisations,
        mpsFor: counts.mpsFor,
        mpsTotal: ASSEMBLY_SEATS,
      },
      demands: demandItems,
    },
    ctx,
  );
}

// The milestones carry the live counts the page shows (`withLiveProgress`), so the twin and the
// page never disagree: two statements, as the page's loader.
async function path(db: AnyDb | undefined, ctx: MdContext) {
  const source = database(db);
  if (source === null) {
    const items = sampleRoadmap();
    const { counts } = sampleData;
    return pathMd(
      {
        milestones: withLiveProgress(
          items.filter((item) => item.kind === "milestone"),
          {
            supporters: counts.supporters,
            organisations: counts.organisations,
            mps: counts.mpsFor,
          },
        ),
        demands: items.filter((item) => item.kind === "demand"),
        updatedAt: new Date(
          Math.max(...sampleData.roadmap.map((row) => row.updatedAt.getTime())),
        ).toISOString(),
      },
      ctx,
    );
  }
  const [counts, roadmap] = await Promise.all([siteCounts(source), roadmapSnapshot(source)]);
  return pathMd(
    {
      milestones: withLiveProgress(roadmap.milestones, {
        supporters: counts.confirmed,
        organisations: counts.organisations,
        mps: counts.mpsFor,
      }),
      demands: roadmap.demands,
      updatedAt: roadmap.updatedAt,
    },
    ctx,
  );
}

async function allies(db: AnyDb | undefined, ctx: MdContext) {
  const source = database(db);
  if (source === null) {
    return alliesMd(
      { organisations: sampleEndorsements("organisation"), experts: sampleEndorsements("person") },
      ctx,
    );
  }
  const [organisations, experts] = await Promise.all([
    approvedEndorsements(source, "organisation"),
    approvedEndorsements(source, "person"),
  ]);
  return alliesMd({ organisations, experts }, ctx);
}

async function mps(db: AnyDb | undefined, ctx: MdContext) {
  const source = database(db);
  const rows =
    source === null
      ? toMpRows(
          sampleData.mps.filter((mp) => mp.active),
          sampleData.mpPositions,
        )
      : await mpsWithLatestPosition(source);
  return mpsMd(rows, ctx);
}

function about(ctx: MdContext) {
  const { contactEmail, repositoryUrl } = serverEnv();
  return aboutMd({ contactEmail: contactEmail ?? null, repositoryUrl: repositoryUrl ?? null }, ctx);
}

const STATIC: Record<string, (ctx: MdContext) => string> = {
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
    case "/":
      return home(db, ctx);
    case "/patot":
      return path(db, ctx);
    case "/sojuznici":
      return allies(db, ctx);
    case "/pratenici":
      return mps(db, ctx);
  }
  return STATIC[page]?.(ctx) ?? null;
}
