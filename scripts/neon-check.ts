// One-off check that the neon-http driver behaves like the PGlite the tests run on:
//   DATABASE_URL=<the PREVIEW branch's connection string> pnpm neon:check
// Prints what it will create and delete, then: creates two pledges and confirms both at once
// (two numbers, never the same), posts three simultaneous pledges for one address (one row), deletes
// every row it made and prints "ok". Any failed check still deletes its rows, prints the reason and
// exits 1.
// It reads DATABASE_URL from the environment only, never from .env.local, so the database it
// touches is always one you named on the command line. It writes to the real tables: run it on the
// preview branch, never on production. Confirming takes two numbers from `supporter_number_seq`
// and deleting a row does not give a number back, so on a database that will go live the first
// supporter would be #3. Rehearse it without Neon: `pnpm neon:check:local`.
import { count, eq, like } from "drizzle-orm";

import { createDb } from "@/db/client.server";
import { supporters } from "@/db/schema";
import { confirmPledge, createPledge } from "@/features/supporters/repository.server";
import { emailHmac } from "@/lib/emailAddress";

// `.invalid` is reserved (RFC 2606): no real person has an address under it, so the rows this
// script makes, and a leftover of a run that was killed half way, are the only ones it deletes.
const DOMAIN = "neon-check.invalid";

function fail(message: string): never {
  throw new Error(message);
}

const check = (condition: boolean, message: string) => (condition ? undefined : fail(message));

function isPostgresUrl(value: string): boolean {
  try {
    return ["postgres:", "postgresql:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

// The connection string holds the password, and a driver error can quote the string it was given
// (`@neondatabase/serverless` does, when it cannot parse it). Nothing this script prints goes
// through without this: the exact value, and anything shaped like a connection string.
let connectionString = "";
const CONNECTION_STRING = /postgres(?:ql)?:\/\/[^\s"']+/gi;
const HIDDEN = "[connection string hidden]";

function redact(text: string): string {
  const hidden = connectionString ? text.replaceAll(connectionString, HIDDEN) : text;
  return hidden.replace(CONNECTION_STRING, HIDDEN);
}

const errorText = (error: unknown) =>
  redact(error instanceof Error ? error.message : String(error));

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("neon-check: DATABASE_URL is not set (export it; .env.local is not read)");
    process.exitCode = 1;
    return;
  }
  // Before anything can quote it: a value that is not a postgres:// address (stray quotes or spaces
  // around it, mostly) is refused without being shown.
  if (!isPostgresUrl(url)) {
    console.error(
      "neon-check: DATABASE_URL is not a postgres:// or postgresql:// address (look for quotes or spaces around it); the value is not shown",
    );
    process.exitCode = 1;
    return;
  }
  connectionString = url;

  const db = createDb(url);
  const run = crypto.randomUUID().slice(0, 8);
  // This run's own key: the rows are deleted at the end, and the real EMAIL_HMAC_KEY is not needed.
  const key = crypto.randomUUID();
  const address = (name: string) => `neon-check-${run}-${name}@${DOMAIN}`;
  const [a, b, same] = [address("a"), address("b"), address("same")];
  const now = new Date();
  const pledge = (email: string) =>
    createPledge(db, { emailHmacKey: key }, { email, language: "mk", source: "/neon-check" }, now);

  console.log(`neon-check on ${new URL(url).host}`);
  console.log("It will CREATE in `supporters`:");
  console.log(`  - 2 pledges (${a}, ${b}), both confirmed at once`);
  console.log(`  - 1 pledge (${same}), posted 3 times at once`);
  console.log("  - two supporter numbers, taken from supporter_number_seq (not given back)");
  console.log(`It will DELETE every row whose email ends in @${DOMAIN}.`);
  console.log("Run it on the preview branch only.\n");

  let failure: unknown;
  try {
    // 1. Two pledges, confirmed together: two different numbers.
    const created = await Promise.all([pledge(a), pledge(b)]);
    check(
      created.every((result) => result.outcome === "created" && result.confirmToken),
      `two new addresses should both be created, got ${created.map((r) => r.outcome).join(", ")}`,
    );
    const confirmed = await Promise.all(
      created.map(({ confirmToken }) => confirmPledge(db, confirmToken ?? "", now)),
    );
    const numbers: number[] = [];
    for (const result of confirmed) {
      if (!result.ok) fail(`a confirmation failed: ${result.reason}`);
      check(!result.alreadyConfirmed, "a first confirmation reported already confirmed");
      numbers.push(result.number);
    }
    check(
      new Set(numbers).size === numbers.length,
      `two confirmations at once got the same number: ${numbers.join(", ")}`,
    );
    console.log(`two confirmations at once: #${numbers.join(" and #")}`);

    // 2. Three simultaneous pledges for one address: one row, one "created".
    const outcomes = (await Promise.all([pledge(same), pledge(same), pledge(same)])).map(
      ({ outcome }) => outcome,
    );
    const [row] = await db
      .select({ total: count() })
      .from(supporters)
      .where(eq(supporters.emailHmac, await emailHmac(key, same)));
    check(row?.total === 1, `three pledges for one address made ${row?.total ?? "no"} rows`);
    check(
      outcomes.filter((outcome) => outcome === "created").length === 1,
      `exactly one of three simultaneous pledges should be created, got ${outcomes.join(", ")}`,
    );
    console.log(`three simultaneous pledges for one address: 1 row (${outcomes.join(", ")})`);
  } catch (error) {
    failure = error;
  }

  // Always: the rows go, whatever happened above.
  try {
    const removed = await db
      .delete(supporters)
      .where(like(supporters.email, `%@${DOMAIN}`))
      .returning({ id: supporters.id });
    const [left] = await db
      .select({ total: count() })
      .from(supporters)
      .where(like(supporters.email, `%@${DOMAIN}`));
    check(left?.total === 0, `${left?.total ?? "some"} neon-check rows are still there`);
    console.log(`deleted ${removed.length} rows`);
  } catch (error) {
    console.error(
      `neon-check: the rows could not be deleted (${errorText(error)}); remove them with`,
    );
    console.error(`  DELETE FROM supporters WHERE email LIKE '%@${DOMAIN}';`);
    failure ??= error;
  }

  if (failure) {
    console.error(`neon-check FAILED: ${errorText(failure)}`);
    process.exitCode = 1;
    return;
  }
  console.log("ok");
}

main().catch((error: unknown) => {
  console.error(`neon-check: unexpected failure: ${errorText(error)}`);
  process.exitCode = 1;
});
