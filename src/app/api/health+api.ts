import { sql } from "drizzle-orm";

import { createDb } from "@/db/client.server";
import { serverEnv } from "@/lib/env.server";
import { succeedsWithin } from "@/lib/health.server";
import { touchRetention } from "@/lib/retention.server";

const DATABASE_TIMEOUT_MS = 2_000;

// `db` is true when `select 1` succeeded within 2 seconds. Sample mode has no database: false. It
// reports; it never fails closed, so a deploy with a missing variable can be diagnosed from here.
// A probe that calls this every few minutes also keeps the retention running (expired pledges,
// pending endorsements, rate limits and sessions are deleted): at most once an hour, only once the
// database has answered, and a failure of it never changes the answer.
export async function GET() {
  const { databaseUrl, sampleMode } = serverEnv();
  const connection = !sampleMode && databaseUrl ? createDb(databaseUrl) : null;
  const db = connection
    ? await succeedsWithin(() => connection.execute(sql`select 1`), DATABASE_TIMEOUT_MS)
    : false;
  if (connection && db) await touchRetention(connection);
  return Response.json({ ok: true, db }, { headers: { "Cache-Control": "no-store" } });
}
