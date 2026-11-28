import { sql } from "drizzle-orm";

import { createDb } from "@/db/client.server";
import { serverEnv } from "@/lib/env.server";
import { succeedsWithin } from "@/lib/health.server";

const DATABASE_TIMEOUT_MS = 2_000;

// `db` is true when `select 1` succeeded within 2 seconds. Sample mode has no database: false. It
// reports; it never fails closed, so a deploy with a missing variable can be diagnosed from here.
export async function GET() {
  const { databaseUrl, sampleMode } = serverEnv();
  const db =
    !sampleMode && databaseUrl
      ? await succeedsWithin(
          () => createDb(databaseUrl).execute(sql`select 1`),
          DATABASE_TIMEOUT_MS,
        )
      : false;
  return Response.json({ ok: true, db }, { headers: { "Cache-Control": "no-store" } });
}
