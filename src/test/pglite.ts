import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

import type { AnyDb } from "@/db/atomic.server";
import * as schema from "@/db/schema";

/** A fresh in-memory Postgres with every migration in `drizzle/` applied. */
export async function testDb(): Promise<{ db: AnyDb; close: () => Promise<void> }> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return { db, close: () => client.close() };
}
