import type { EndorsementKind } from "@/features/allies/types";
import type { MpRow } from "@/features/mps/types";
import type { Lane, RoadmapKind } from "@/features/roadmap/types";

// What the review page's loader returns. Plain JSON, and only what the page shows: never a
// password hash, a session token, another reviewer, or a column the page has no use for.

// A pending endorsement in full: the page is private, so it may show the contact address (which is
// how the reviewer checks the signature) that no public page ever carries.
export type ReviewEndorsement = {
  id: number;
  kind: EndorsementKind;
  name: string;
  title: string | null;
  website: string | null;
  quote: string | null;
  contactEmail: string | null;
  // ISO timestamp.
  signedAt: string;
};

// A milestone or a demand as the editor shows it. `target` is what a milestone's progress counts
// towards; `live` says the site takes that progress from its own counts, so a number typed here
// would change nothing.
export type ReviewRoadmapItem = {
  key: string;
  kind: RoadmapKind;
  lane: Lane;
  order: number;
  // In Macedonian: the page has no other language.
  title: string;
  status: string;
  progress: number | null;
  // "yyyy-mm-dd".
  date: string | null;
  target: number | null;
  live: boolean;
};

export type ReviewCounts = {
  // Pledges by status.
  confirmed: number;
  pending: number;
  deleted: number;
  // Approved endorsements.
  organisations: number;
  experts: number;
  // Members whose latest position is "for", of the active members.
  mpsFor: number;
  mpsTotal: number;
};

export type ReviewData =
  // Development without a database: there are no accounts to sign in with, and none are faked.
  | { state: "unavailable" }
  | { state: "login" }
  | {
      state: "review";
      reviewer: { name: string };
      pending: ReviewEndorsement[];
      roadmap: ReviewRoadmapItem[];
      mps: MpRow[];
      counts: ReviewCounts;
    };
