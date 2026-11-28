import type { Endorsement, Mp, RoadmapItem } from "@/db/schema";
import { ROADMAP_SEED } from "@/features/roadmap/data/seed";
import { sourceById } from "@/features/sources/data/sources";

// Fake data for development without a database (`serverEnv().sampleMode`, never in production).
// Everything here is made up and obviously so: no real supporters, organisations or people.

const SAMPLE_DATE = new Date("2026-01-01T00:00:00.000Z");

const roadmap: RoadmapItem[] = ROADMAP_SEED.map((item, index) => ({
  id: index + 1,
  key: item.key,
  kind: item.kind,
  lane: item.lane,
  order: item.order,
  titleMk: item.title.mk,
  titleEn: item.title.en,
  textMk: item.text.mk,
  textEn: item.text.en,
  status: item.status,
  target: item.kind === "milestone" ? (item.target ?? null) : null,
  progress: item.kind === "milestone" ? (item.progress ?? null) : null,
  date: item.kind === "milestone" ? (item.date ?? null) : null,
  sourceUrl: sourceById(item.sourceIds[0] ?? "")?.url ?? null,
  updatedAt: SAMPLE_DATE,
}));

const sampleEndorsement = (id: number, name: string, slug: string, title: string): Endorsement => ({
  id,
  kind: "organisation",
  name,
  slug,
  title,
  website: null,
  logoKey: null,
  quote: null,
  contactEmail: `${slug}@primer.example`,
  publishConsentVersion: "sample",
  status: "approved",
  reason: null,
  signedAt: SAMPLE_DATE,
  verifiedHow: "sample",
  verifiedBy: "sample",
  createdAt: SAMPLE_DATE,
  decidedAt: SAMPLE_DATE,
});

const sampleMp = (n: number, party: string): Mp => ({
  id: `sample-mp-${n}`,
  name: `Име Презиме ${n}`,
  party,
  constituency: `Изборна единица ${n}`,
  active: true,
});

const sampleEndorsements: Endorsement[] = [
  sampleEndorsement(1, "Здружение Пример", "zdruzenie-primer", "Здружение (пример)"),
  sampleEndorsement(2, "Институт за примери", "institut-za-primeri", "Институт (пример)"),
];

export const sampleData = {
  // Organisations are the approved endorsements, so the count follows the list.
  counts: {
    supporters: 1247,
    lastNumber: 1247,
    organisations: sampleEndorsements.length,
    mpsFor: 0,
  },
  endorsements: sampleEndorsements,
  roadmap,
  mps: [sampleMp(1, "Партија А"), sampleMp(2, "Партија Б"), sampleMp(3, "Партија А")],
};

export type SampleData = typeof sampleData;
