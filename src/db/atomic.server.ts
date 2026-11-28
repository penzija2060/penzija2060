import type { SQLWrapper } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import type { PgDatabase } from "drizzle-orm/pg-core";

import type * as schema from "./schema";

// Production runs on neon-http and tests on PGlite, so shared code takes this type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyDb = PgDatabase<any, typeof schema>;

type Batchable = { batch: (statements: BatchItem<"pg">[]) => Promise<unknown[]> };

const hasBatch = (db: AnyDb): db is AnyDb & Batchable =>
  typeof (db as Partial<Batchable>).batch === "function";

/**
 * Runs the statements as one transaction: all or nothing.
 *
 * neon-http has `batch` (one non-interactive transaction) but no `transaction`; PGlite has
 * `transaction` but no `batch`. Every statement is built before the request is sent, so no
 * statement may depend on a client-side result of an earlier one: use SQL subqueries instead.
 *
 * Results are never returned (the two drivers shape them differently): a caller that needs data
 * afterwards runs a separate query after the transaction. The PGlite fallback supports insert,
 * update and delete builders and `sql` / `db.execute` statements, not relational query builders.
 */
export async function runAtomic(db: AnyDb, statements: BatchItem<"pg">[]): Promise<void> {
  if (hasBatch(db)) {
    await db.batch(statements);
    return;
  }
  await db.transaction(async (tx) => {
    for (const statement of statements) {
      await tx.execute(statement as unknown as SQLWrapper);
    }
  });
}
