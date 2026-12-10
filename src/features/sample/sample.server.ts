import type { Endorsement, Mp, MpPosition, RoadmapItem } from "@/db/schema";
import { toMpRows } from "@/features/mps/utils/rows";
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
  updatedBy: null,
}));

const sampleEndorsement = (
  id: number,
  kind: Endorsement["kind"],
  name: string,
  slug: string,
  title: string,
  signedAt: Date,
): Endorsement => ({
  id,
  kind,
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
  signedAt,
  verifiedHow: "sample",
  verifiedBy: "sample",
  createdAt: signedAt,
  decidedAt: signedAt,
});

const sampleMp = (n: number, party: string): Mp => ({
  id: `sample-mp-${n}`,
  name: `Име Презиме ${n}`,
  party,
  constituency: `ИЕ ${n}`,
  // Sample data never carries an address that could be real.
  email: null,
  active: true,
});

// Made-up answers, one MP in each of the four categories (an answer has a date and a source; the
// fourth has only the letter that has not been answered).
const samplePosition = (n: number, mpId: number, overrides: Partial<MpPosition>): MpPosition => ({
  id: n,
  mpId: `sample-mp-${mpId}`,
  position: "no_reply",
  date: null,
  sourceUrl: null,
  note: null,
  letterSentAt: null,
  recordedBy: "пример",
  createdAt: SAMPLE_DATE,
  ...overrides,
});

const sampleMps = [
  sampleMp(1, "Партија А"),
  sampleMp(2, "Партија Б"),
  sampleMp(3, "Партија А"),
  sampleMp(4, "Партија Б"),
];

const sampleMpPositions: MpPosition[] = [
  samplePosition(1, 1, {
    position: "for",
    date: "2026-01-20",
    sourceUrl: "https://primer.example/izjava-1",
  }),
  samplePosition(2, 2, {
    position: "against",
    date: "2026-01-22",
    sourceUrl: "https://primer.example/izjava-2",
  }),
  samplePosition(3, 3, {
    position: "partial",
    date: "2026-01-25",
    sourceUrl: "https://primer.example/izjava-3",
  }),
  samplePosition(4, 4, { letterSentAt: new Date("2026-01-10T00:00:00.000Z") }),
];

const sampleEndorsements: Endorsement[] = [
  sampleEndorsement(
    1,
    "organisation",
    "Здружение Пример",
    "zdruzenie-primer",
    "Здружение (пример)",
    SAMPLE_DATE,
  ),
  sampleEndorsement(
    2,
    "organisation",
    "Институт за примери",
    "institut-za-primeri",
    "Институт (пример)",
    new Date("2026-01-15T00:00:00.000Z"),
  ),
  sampleEndorsement(
    3,
    "person",
    "Име Презиме 1",
    "ime-prezime-1",
    "економист (пример)",
    new Date("2026-02-01T00:00:00.000Z"),
  ),
  sampleEndorsement(
    4,
    "person",
    "Име Презиме 2",
    "ime-prezime-2",
    "правник (пример)",
    new Date("2026-02-10T00:00:00.000Z"),
  ),
];

export const sampleData = {
  // Organisations are the approved endorsements of that kind, so the count follows the list.
  counts: {
    supporters: 1247,
    lastNumber: 1247,
    organisations: sampleEndorsements.filter((row) => row.kind === "organisation").length,
    // The home page counts the members whose position is "for", as the table does.
    mpsFor: toMpRows(sampleMps, sampleMpPositions).filter((row) => row.position === "for").length,
  },
  endorsements: sampleEndorsements,
  roadmap,
  mps: sampleMps,
  mpPositions: sampleMpPositions,
};

export type SampleData = typeof sampleData;
