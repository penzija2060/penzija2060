import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

import type { AnyDb } from "@/db/atomic.server";
import * as schema from "@/db/schema";

/**
 * A fresh in-memory Postgres with every migration in `drizzle/` applied. `client` lets a test hand
 * in its own PGlite (see `countedDb` in `./subrequests`).
 */
export async function testDb(
  client: PGlite = new PGlite(),
): Promise<{ db: AnyDb; close: () => Promise<void> }> {
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return { db, close: () => client.close() };
}
