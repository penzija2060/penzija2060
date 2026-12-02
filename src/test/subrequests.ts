import { PGlite } from "@electric-sql/pglite";

import type { AnyDb } from "@/db/atomic.server";

import { testDb } from "./pglite";

// EAS Hosting runs the site as a Cloudflare Worker, and on the Free plan a Worker request is allowed
// TEN subrequests: every network call counts, so every Neon query (neon-http is one HTTP request per
// statement, or per `batch`) and every Resend send. The eleventh fails the request ("Too many
// subrequests by single Worker invocation"). Every request path stays within this budget, which
// leaves room for a slow retry and for a cap counted differently than we count.
export const SUBREQUEST_CAP = 10;
export const SUBREQUEST_BUDGET = 7;

export type CountedDb = {
  db: AnyDb;
  /** The statements sent since the last `reset`. */
  statements: () => number;
  reset: () => void;
  close: () => Promise<void>;
};

/**
 * A test database that counts what neon-http would send as HTTP requests: drizzle's PGlite driver
 * sends every statement through `client.query` (one subrequest each on neon-http) and a
 * transaction through `client.transaction`, whose statements go to the transaction's own object
 * and so count once (neon-http runs it as one `batch`, one HTTP request).
 */
export async function countedDb(): Promise<CountedDb> {
  const client = new PGlite();
  let statements = 0;
  const counted = new Proxy(client, {
    get(target, property, receiver) {
      const value: unknown = Reflect.get(target, property, receiver);
      if (typeof value !== "function") return value;
      if (property === "query" || property === "transaction") {
        return (...args: unknown[]) => {
          statements += 1;
          return (value as (...a: unknown[]) => unknown).apply(target, args);
        };
      }
      return (value as (...a: unknown[]) => unknown).bind(target);
    },
  });
  const { db, close } = await testDb(counted);
  statements = 0;
  return {
    db,
    statements: () => statements,
    reset: () => {
      statements = 0;
    },
    close,
  };
}
