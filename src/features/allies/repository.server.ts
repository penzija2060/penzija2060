import { and, count, eq } from "drizzle-orm";

import type { AnyDb } from "@/db/atomic.server";
import { endorsements } from "@/db/schema";

/**
 * The public count of endorsements of `kind`: approved ones only, never pending or rejected. An
 * endorsement is approved only with the submitter's consent to publish and a recorded way it was
 * verified.
 */
export async function approvedCount(db: AnyDb, kind: "organisation" | "person"): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(endorsements)
    .where(and(eq(endorsements.kind, kind), eq(endorsements.status, "approved")));
  return row?.total ?? 0;
}
