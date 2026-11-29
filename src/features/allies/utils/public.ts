import type { Endorsement } from "@/db/schema";

import type { PublicEndorsement } from "../types";

type Row = Pick<Endorsement, "slug" | "name" | "title" | "website" | "quote" | "signedAt">;

// The fields a visitor may see, picked one by one: a column added to the table later is not
// published until it is added here.
export function toPublicEndorsement(row: Row): PublicEndorsement {
  return {
    slug: row.slug,
    name: row.name,
    ...(row.title ? { title: row.title } : {}),
    ...(row.website ? { website: row.website } : {}),
    ...(row.quote ? { quote: row.quote } : {}),
    signedAt: row.signedAt.toISOString(),
  };
}
