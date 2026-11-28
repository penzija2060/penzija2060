import { deferTask, setResponseHeaders, StatusError } from "expo-server";

import type { AnyDb } from "@/db/atomic.server";
import { localizedHref } from "@/i18n/route";
import { emailConfigured, sendEmail, type OutgoingEmail } from "@/lib/email.server";
import { isValidEmail, normaliseEmail } from "@/lib/emailAddress";
import { requireDb, serverEnv, type ServerEnv } from "@/lib/env.server";
import { isSameOrigin, siteOrigin } from "@/lib/origin.server";
import { checkRateLimit, clientKey, rateLimitEmailKey } from "@/lib/rateLimit.server";
import { TOKEN_PATTERN } from "@/lib/token.server";

import { confirmationEmail, deletedEmail } from "./email";
import { confirmPledge, createPledge, deleteByManageToken } from "./repository.server";
import { cleanSource, parseLanguage } from "./utils/input";
import { pledgeOutcomeMessage } from "./utils/state";

// The three write routes (`/api/pledge`, `/api/potvrdi`, `/api/odjavi`). The route files only hand
// these the live dependencies; tests hand them PGlite and a fake sender.

export type ApiDeps = {
  env: ServerEnv;
  // A function, so nothing that can fail closed runs before the Origin check.
  db: () => AnyDb;
  now: () => Date;
  send: (email: OutgoingEmail) => Promise<void>;
  // Runs `task` without making the response wait for it. In production it is `deferTask`, which
  // needs the request scope, so `liveDeps()` is called inside the handler. Tests run the task and
  // collect its promise.
  background: (task: () => Promise<void>) => void;
  siteOrigin: (request: Request) => string;
};

export function liveDeps(): ApiDeps {
  const env = serverEnv();
  return {
    env,
    db: requireDb,
    now: () => new Date(),
    send: sendEmail,
    background: (task) => deferTask(task),
    siteOrigin: (request) => siteOrigin(request, env),
  };
}

const CLIENT_LIMIT = { count: 10, windowSeconds: 60 * 60 };
const EMAIL_LIMIT = { count: 3, windowSeconds: 24 * 60 * 60 };
const MAX_BODY_CHARS = 4_096;

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const forbidden = () => json({ ok: false, problem: "origin" }, 403);

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_CHARS) return null;
    const body: unknown = JSON.parse(text);
    return body !== null && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

// Sample data has no database to write to: joining is unavailable, never faked.
const unavailable = () => json({ ok: false, problem: "unavailable" }, 503);

export async function handlePledge(request: Request, deps: ApiDeps): Promise<Response> {
  if (!isSameOrigin(request)) return forbidden();
  const { env } = deps;
  if (env.sampleMode) return unavailable();
  // In production a missing DATABASE_URL, EMAIL_HMAC_KEY or RATE_LIMIT_SALT is a 503 here, and so
  // is a missing email key: a pledge nobody can confirm is not stored.
  const db = deps.db();
  if (!emailConfigured(env)) throw new StatusError(503);

  const body = await readBody(request);
  if (!body) return json({ ok: false, problem: "body" }, 400);
  const language = parseLanguage(body.language);
  const message = pledgeOutcomeMessage("created", language);

  // A bot fills every field. It gets the same answer a person gets, and nothing is stored.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return json({ ok: true, message });
  }
  if (typeof body.email !== "string" || !isValidEmail(body.email)) {
    return json({ ok: false, problem: "email" }, 400);
  }
  const email = normaliseEmail(body.email);

  const now = deps.now();
  const day = now.toISOString().slice(0, 10);
  const byClient = await checkRateLimit(
    db,
    await clientKey(request, env.rateLimitSalt, day),
    CLIENT_LIMIT.count,
    CLIENT_LIMIT.windowSeconds,
    now,
  );
  const byEmail = byClient.allowed
    ? await checkRateLimit(
        db,
        await rateLimitEmailKey(env.rateLimitSalt, email),
        EMAIL_LIMIT.count,
        EMAIL_LIMIT.windowSeconds,
        now,
      )
    : byClient;
  if (!byEmail.allowed) {
    setResponseHeaders({ "Retry-After": String(byEmail.retryAfterSeconds) });
    return json({ ok: false, problem: "rate_limited" }, 429);
  }

  const result = await createPledge(
    db,
    env,
    { email, language, source: cleanSource(body.source) },
    now,
  );
  // Only a created or resent pledge sends anything, and only after the row is stored. The send
  // runs after the answer: waiting for it (or reporting its failure) would make a new address
  // answer slower, or differently, than one that is already confirmed, and so reveal which are.
  if (result.confirmToken) {
    const path = localizedHref("/potvrdi", language);
    const link = `${deps.siteOrigin(request)}${path}?t=${result.confirmToken}`;
    const message = confirmationEmail(language, link);
    deps.background(async () => {
      try {
        await deps.send({ to: email, ...message });
      } catch (error) {
        // The error's name only: never the address, the link or the provider's message.
        console.error(
          "confirmation email failed:",
          error instanceof Error ? error.name : "unknown",
        );
      }
    });
  }
  return json({ ok: true, message: pledgeOutcomeMessage(result.outcome, language) });
}

// The page at /potvrdi only shows a button (mail scanners fetch links); this POST is what
// confirms. A first and a repeated confirmation answer alike: the way to the welcome page.
export async function handleConfirm(request: Request, deps: ApiDeps): Promise<Response> {
  if (!isSameOrigin(request)) return forbidden();
  if (deps.env.sampleMode) return unavailable();
  const db = deps.db();

  const body = await readBody(request);
  if (!body) return json({ ok: false, problem: "body" }, 400);
  if (typeof body.t !== "string" || !TOKEN_PATTERN.test(body.t)) {
    return json({ ok: false, reason: "invalid" });
  }
  const result = await confirmPledge(db, body.t, deps.now());
  if (!result.ok) return json({ ok: false, reason: result.reason });
  const welcome = localizedHref("/dobredojde", result.language);
  return json({ ok: true, redirect: `${welcome}?m=${result.manageToken}` });
}

// Deletion is a right, so the confirmation email is best effort: a failed send never undoes it.
export async function handleUnsubscribe(request: Request, deps: ApiDeps): Promise<Response> {
  if (!isSameOrigin(request)) return forbidden();
  if (deps.env.sampleMode) return unavailable();
  const db = deps.db();

  const body = await readBody(request);
  if (!body) return json({ ok: false, problem: "body" }, 400);
  if (typeof body.m !== "string" || !TOKEN_PATTERN.test(body.m)) {
    return json({ ok: false, reason: "invalid" });
  }
  const deleted = await deleteByManageToken(db, body.m, deps.now());
  if (!deleted) return json({ ok: false, reason: "invalid" });
  if (deleted.email) {
    try {
      await deps.send({ to: deleted.email, ...deletedEmail(deleted.language) });
    } catch (error) {
      console.error("deletion email failed:", error instanceof Error ? error.name : "unknown");
    }
  }
  return json({ ok: true });
}
