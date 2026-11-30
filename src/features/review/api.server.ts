import type { AnyDb } from "@/db/atomic.server";
import { requireDb, serverEnv } from "@/lib/env.server";
import { errorLabel, json, readBody } from "@/lib/http.server";
import { isSameOrigin } from "@/lib/origin.server";
import { RuleError } from "@/lib/rules";
import { tryRetention } from "@/lib/retention.server";

import { runAction } from "./actions.server";
import { clearedCookie, login, logout, reviewerFromRequest, sessionCookie } from "./session.server";
import { parseAction } from "./utils/rules";

// The review page's only endpoint (`POST /api/review`). The route file hands the live database to
// `handleReview`; tests hand it PGlite.
//
// The order of the checks is the contract: the origin of EVERY action, login included, then the
// body, then `login` and `logout`, then the session, then the action. The retention (everything past
// its keeping time is deleted) runs only once somebody has authenticated, after a login that
// succeeded or with a session that is valid: the `Origin` header is not a secret, so a call that
// has proved nothing must not be able to make the database work. Every answer is `{ ok, error? }`
// with a code the page translates (`review.errors.<code>`), never a message of ours or anything
// the request said; an unexpected failure is logged as its name and SQLSTATE only.

// A letter to every member of the Assembly is 120 ids of 36 characters (about 4.7 KB), past the
// 4 KiB the other write routes allow; nothing else here comes near it.
const MAX_BODY_CHARS = 16_384;

const refused = (error: string, status: number) => json({ ok: false, error }, status);

export async function handleReview(db: AnyDb, request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return refused("origin", 403);

  try {
    const now = new Date();

    const body = await readBody(request, MAX_BODY_CHARS);
    const action = parseAction(body);
    if (!action) return refused("body", 400);

    if (action.action === "login") {
      const result = await login(db, action.email, action.password, now);
      // The same answer for a wrong password, an unknown address, a locked and a disabled account,
      // so nothing says whether an account exists.
      if (!result.ok) return refused("login", 401);
      await tryRetention(db, now);
      return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(request, result.token) });
    }
    if (action.action === "logout") {
      await logout(db, request);
      return json({ ok: true }, 200, { "Set-Cookie": clearedCookie(request) });
    }

    const reviewer = await reviewerFromRequest(db, request, now);
    if (!reviewer) return refused("session", 401);
    await tryRetention(db, now);

    return json({ ok: true, ...(await runAction(db, reviewer, action)) });
  } catch (error) {
    // A rule the reviewer broke: its code, which the page turns into a sentence.
    if (error instanceof RuleError) return refused(error.code, 400);
    console.error("review failed:", errorLabel(error));
    return refused("error", 500);
  }
}

/**
 * The route's live wiring. The origin is checked before anything that can fail closed (sample
 * mode, a missing `DATABASE_URL`): a request from another site is a 403 whatever state the
 * deployment is in. Sample data has no accounts and none are ever faked, so there it is
 * unavailable.
 */
export async function reviewRoute(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return refused("origin", 403);
  if (serverEnv().sampleMode) return refused("unavailable", 503);
  return handleReview(requireDb(), request);
}
