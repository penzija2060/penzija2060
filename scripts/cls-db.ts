// Preload for `pnpm cls:serve`; never part of the site. A production build fails closed without a
// database (every loader answers 503, and sample data is development-only), so `/` and `/en`
// cannot be measured against it. This answers the Neon HTTP driver's requests from an in-memory
// PGlite database that holds the sample data and the 120 members of data/mps.csv, so the production
// bundle runs unmodified and the pages render with their database-backed counts and the live join
// form.
import { PGlite, types } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import * as schema from "@/db/schema";
import { endorsements, roadmapItems } from "@/db/schema";
import { upsertMps } from "@/features/mps/repository.server";
import { parseMpsCsv } from "@/features/mps/utils/csvParse";
import { sampleData } from "@/features/sample/sample.server";

const MOCK_HOST = "cls-mock.invalid";

type Request = { query: string; params?: unknown[] };
type Reply = { command: string; rowCount: number; rows: unknown[][]; fields: unknown[] };

const client = new PGlite();
const ready = (async () => {
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: join(process.cwd(), "drizzle") });
  await db.insert(roadmapItems).values(sampleData.roadmap.map(({ id: _id, ...item }) => item));
  await db.insert(endorsements).values(sampleData.endorsements.map(({ id: _id, ...row }) => row));
  // The 120 real members (public officials, names and groups as the Assembly lists them), none of
  // them on record: the page as it is at launch, at its full length.
  await upsertMps(db, parseMpsCsv(readFileSync(join(process.cwd(), "data/mps.csv"), "utf8")));
  // The numbers the sample data shows, as real rows: confirmed supporters 1..1247.
  await client.query(
    `INSERT INTO supporters (email_hmac, confirm_token_hash, confirm_expires_at, status, number,
       language, source, consent_version, confirmed_at)
     SELECT 'hmac' || n, 'token' || n, now(), 'confirmed', n, 'mk', '/', 'sample', now()
     FROM generate_series(1, ${sampleData.counts.supporters}) AS n`,
  );
  // Those rows took their numbers by hand: move the sequence past them, as confirming them would
  // have, so the next confirmation (scripts/neon-check.ts runs against this) is #1248, not #1.
  await client.query(`SELECT setval('supporter_number_seq', ${sampleData.counts.lastNumber})`);
})();

// The Neon driver asks for raw text and parses it itself, so hand every column back unparsed.
const rawText = Object.fromEntries(
  Object.values(types.types).map((oid) => [oid, (value: string) => value]),
);

async function run({ query, params = [] }: Request): Promise<Reply> {
  await ready;
  const result = await client.query<unknown[]>(query, params, {
    rowMode: "array",
    parsers: rawText,
  });
  return {
    command: query.trimStart().split(/\s/, 1)[0]?.toUpperCase() ?? "",
    rowCount: result.affectedRows ?? result.rows.length,
    rows: result.rows,
    fields: result.fields.map(({ name, dataTypeID }) => ({ name, dataTypeID })),
  };
}

// The Expo CLI replaces `globalThis.fetch` when it starts, after this preload has run, so the
// mock sits behind an accessor that takes the CLI's fetch as the fallback instead of losing to it.
let realFetch = globalThis.fetch;
const mockFetch: typeof fetch = async (input, init) => {
  const connection = new Headers(init?.headers).get("Neon-Connection-String") ?? "";
  if (!connection.includes(MOCK_HOST)) return realFetch(input, init);
  const body = JSON.parse(String(init?.body)) as Request | { queries: Request[] };
  const payload =
    "queries" in body ? { results: await Promise.all(body.queries.map(run)) } : await run(body);
  return Response.json(payload);
};
Object.defineProperty(globalThis, "fetch", {
  configurable: true,
  get: () => mockFetch,
  set: (next: typeof fetch) => {
    realFetch = next;
  },
});
