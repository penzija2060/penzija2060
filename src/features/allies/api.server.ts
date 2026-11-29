import { setResponseHeaders } from "expo-server";

import type { AnyDb } from "@/db/atomic.server";
import { requireDb, serverEnv, type ServerEnv } from "@/lib/env.server";
import { json, readBody } from "@/lib/http.server";
import { isSameOrigin } from "@/lib/origin.server";
import { checkRateLimit, clientKey } from "@/lib/rateLimit.server";

import { createEndorsement } from "./repository.server";
import { parseEndorsement } from "./utils/input";

// The write route of the allies page (`/api/endorse`). The route file only hands this the live
// dependencies; tests hand it PGlite. Nothing is emailed: the reviewer writes to the contact
// address after checking the signature, and what a person wrote is never logged.

export type EndorseDeps = {
  env: ServerEnv;
  // A function, so nothing that can fail closed runs before the Origin check.
  db: () => AnyDb;
  now: () => Date;
};

export function liveEndorseDeps(): EndorseDeps {
  return { env: serverEnv(), db: requireDb, now: () => new Date() };
}

const CLIENT_LIMIT = { count: 5, windowSeconds: 60 * 60 };

// The form's honeypot. Not `website`: that is a real field of this form (the organisation's site),
// so a bot that fills every field would be told apart from a person by a field no person sees.
const HONEYPOT = "website_confirm";

const forbidden = () => json({ ok: false, error: "allies.form.error" }, 403);
const failed = (status: number) => json({ ok: false, error: "allies.form.error" }, status);

// The error's name and, for a database error, Postgres' five-character error code (23505, 42P01):
// enough to diagnose a failure, and about nobody. drizzle's own message carries the query's
// parameters, which here are a name and an address.
function errorLabel(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";
  const code = [error, error.cause].map((e) => (e as { code?: unknown } | undefined)?.code);
  const sqlState = code.find((c) => typeof c === "string" && /^[0-9A-Z]{5}$/.test(c));
  return typeof sqlState === "string" ? `${error.name} ${sqlState}` : error.name;
}

export async function handleEndorse(request: Request, deps: EndorseDeps): Promise<Response> {
  if (!isSameOrigin(request)) return forbidden();
  const { env } = deps;
  // Sample data has no database to write to: signing is unavailable, never faked.
  if (env.sampleMode) return json({ ok: false, error: "allies.form.unavailable" }, 503);
  // In production a missing DATABASE_URL, EMAIL_HMAC_KEY or RATE_LIMIT_SALT is a 503 here.
  const db = deps.db();

  const body = await readBody(request);
  if (!body) return failed(400);

  // A bot fills every field. It gets the answer a person gets, and nothing is stored.
  const trap = body[HONEYPOT];
  if (trap !== undefined && trap !== null && trap !== "") return json({ ok: true });

  try {
    const now = deps.now();
    const day = now.toISOString().slice(0, 10);
    // Its own window: the key of the pledge form's limit is the same HMAC, so the prefix keeps
    // the two counters apart.
    const limit = await checkRateLimit(
      db,
      await clientKey(request, env.rateLimitSalt, `endorse:${day}`),
      CLIENT_LIMIT.count,
      CLIENT_LIMIT.windowSeconds,
      now,
    );
    if (!limit.allowed) {
      setResponseHeaders({ "Retry-After": String(limit.retryAfterSeconds) });
      return json({ ok: false, error: "allies.form.rateLimited" }, 429);
    }

    const parsed = parseEndorsement(body);
    // The key of the message to show, never the value that was refused.
    if (!parsed.ok) return json({ ok: false, error: parsed.error }, 400);

    await createEndorsement(db, parsed.value);
    return json({ ok: true });
  } catch (error) {
    console.error("endorsement failed:", errorLabel(error));
    return failed(500);
  }
}
