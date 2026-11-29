// What the write routes (`/api/pledge`, `/api/endorse`, …) share: a JSON answer that is never
// cached, and a request body that is read defensively.

const MAX_BODY_CHARS = 4_096;

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The body as a JSON object, or null when it is too long, not JSON, or not an object. */
export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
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
