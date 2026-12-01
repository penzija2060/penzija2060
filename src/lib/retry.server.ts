import { errorLabel } from "./http.server";

const ATTEMPTS = 3;
const PAUSE_MS = 150;

/**
 * Runs a READ again when it fails: Neon's own notes on the HTTP driver say brief connection drops
 * happen and recommend a retry, and on EAS Hosting a page that issues many queries sees them.
 * Never for a write (a dropped write may still have landed). Each failure is logged by name and
 * SQLSTATE only, with the cause's name when there is one; the last error is rethrown.
 */
export async function retryRead<T>(label: string, run: () => Promise<T>): Promise<T> {
  let last: unknown;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      return await run();
    } catch (error) {
      last = error;
      const cause = (error as { cause?: { name?: string; message?: string } }).cause;
      console.error(
        `${label}: attempt ${attempt}/${ATTEMPTS} failed: ${errorLabel(error)}; cause: ${cause?.name ?? "none"} ${(cause?.message ?? "").slice(0, 200)}`,
      );
      if (attempt < ATTEMPTS) await new Promise((r) => setTimeout(r, PAUSE_MS * attempt));
    }
  }
  throw last;
}
