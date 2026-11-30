// What the write routes (`/api/pledge`, `/api/endorse`, …) share: a JSON answer that is never
// cached, a request body that is read defensively, and the only way a failure is logged.

const MAX_BODY_CHARS = 4_096;

/** A JSON answer that is never cached; `headers` adds to that (the review route's `Set-Cookie`). */
export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/**
 * The body as a JSON object, or null when it is longer than `maxChars` (4 KiB unless a route that
 * knows better asks for more), not JSON, or not an object. A request that says in its
 * `content-length` that the body is longer is refused before the body is read (the header counts
 * bytes, the cap counts characters: the bodies these routes take are ASCII or short, so the two
 * agree); one that does not say, or says wrongly, is refused after the read.
 */
export async function readBody(
  request: Request,
  maxChars = MAX_BODY_CHARS,
): Promise<Record<string, unknown> | null> {
  try {
    const declared = request.headers.get("content-length") ?? "";
    if (/^\d+$/.test(declared) && Number(declared) > maxChars) return null;
    const text = await request.text();
    if (text.length > maxChars) return null;
    const body: unknown = JSON.parse(text);
    return body !== null && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * What may be logged about an unexpected failure in a write route: the error's name and, for a
 * database error, Postgres' five-character error code (23505, 42P01). Enough to diagnose it, and
 * about nobody: drizzle's own message (`DrizzleQueryError`) carries the query's bound parameters,
 * which here are an email address or a name, so a caught error is never logged as it is.
 */
export function errorLabel(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";
  const codes = [error, error.cause].map((e) => (e as { code?: unknown } | undefined)?.code);
  const sqlState = codes.find((code) => typeof code === "string" && /^[0-9A-Z]{5}$/.test(code));
  return typeof sqlState === "string" ? `${error.name} ${sqlState}` : error.name;
}
