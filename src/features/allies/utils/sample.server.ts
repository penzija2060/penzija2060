import { sampleData } from "@/features/sample/sample.server";

import type { EndorsementKind, PublicEndorsement } from "../types";
import { toPublicEndorsement } from "./public";

// The fake approved endorsements of `sampleData` (development without a database, never
// production), oldest first, as the repository returns the real ones.
export const sampleEndorsements = (kind: EndorsementKind): PublicEndorsement[] =>
  sampleData.endorsements
    .filter((row) => row.kind === kind && row.status === "approved")
    .sort((a, b) => a.signedAt.getTime() - b.signedAt.getTime() || a.id - b.id)
    .map(toPublicEndorsement);
